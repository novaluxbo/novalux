// hooks/useSidebar.js
'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

// Constantes de comportamiento — calibradas para "snappy pero pulido"
const STORAGE_KEY = 'sidebar-collapsed'
const HOVER_DELAY_MS = 80         // Expandir: 80ms (rápido, evita flicker)
const COLLAPSE_DELAY_MS = 200     // Colapsar: 200ms (permite mover el mouse dentro)

export function useSidebar() {
    const [isCollapsed, setIsCollapsedState] = useState(() => {
        if (typeof window === 'undefined') return true
        try {
            const saved = window.localStorage.getItem(STORAGE_KEY)
            if (saved === null) return true
            return saved === 'true'
        } catch {
            return true
        }
    })

    const [isHovered, setIsHovered] = useState(false)
    const [isMobile, setIsMobile] = useState(false)

    const hoveredRef = useRef(false)
    const mobileRef = useRef(false)
    const expandTimerRef = useRef(null)
    const collapseTimerRef = useRef(null)

    useEffect(() => { hoveredRef.current = isHovered }, [isHovered])
    useEffect(() => { mobileRef.current = isMobile }, [isMobile])

    useEffect(() => {
        if (typeof window === 'undefined') return
        try {
            window.localStorage.setItem(STORAGE_KEY, String(isCollapsed))
        } catch {
            // ignorar
        }
    }, [isCollapsed])

    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 768
            setIsMobile(mobile)
            mobileRef.current = mobile
        }

        checkMobile()
        window.addEventListener('resize', checkMobile)

        return () => window.removeEventListener('resize', checkMobile)
    }, [])

    const clearExpandTimer = useCallback(() => {
        if (expandTimerRef.current) {
            clearTimeout(expandTimerRef.current)
            expandTimerRef.current = null
        }
    }, [])

    const clearCollapseTimer = useCallback(() => {
        if (collapseTimerRef.current) {
            clearTimeout(collapseTimerRef.current)
            collapseTimerRef.current = null
        }
    }, [])

    const setIsCollapsed = useCallback((valueOrFn) => {
        setIsCollapsedState((prev) => {
            const next = typeof valueOrFn === 'function' ? valueOrFn(prev) : valueOrFn
            return next
        })
    }, [])

    const handleMouseEnter = useCallback(() => {
        setIsHovered(true)
        hoveredRef.current = true

        if (mobileRef.current) return

        clearCollapseTimer()

        clearExpandTimer()
        expandTimerRef.current = setTimeout(() => {
            if (hoveredRef.current) {
                setIsCollapsed(false)
            }
        }, HOVER_DELAY_MS)
    }, [clearCollapseTimer, clearExpandTimer, setIsCollapsed])

    const handleMouseLeave = useCallback(() => {
        setIsHovered(false)
        hoveredRef.current = false

        clearExpandTimer()

        if (mobileRef.current) return

        clearCollapseTimer()
        collapseTimerRef.current = setTimeout(() => {
            if (!hoveredRef.current) {
                setIsCollapsed(true)
            }
        }, COLLAPSE_DELAY_MS)
    }, [clearCollapseTimer, clearExpandTimer, setIsCollapsed])

    const toggleSidebar = useCallback(() => {
        clearExpandTimer()
        clearCollapseTimer()
        setIsCollapsed((prev) => !prev)
    }, [clearExpandTimer, clearCollapseTimer, setIsCollapsed])

    useEffect(() => {
        return () => {
            clearExpandTimer()
            clearCollapseTimer()
        }
    }, [clearExpandTimer, clearCollapseTimer])

    return {
        isCollapsed,
        setIsCollapsed,
        isHovered,
        isMobile,
        handleMouseEnter,
        handleMouseLeave,
        toggleSidebar,
    }
}