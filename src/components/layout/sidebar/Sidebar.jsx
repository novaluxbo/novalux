// components/layout/sidebar/Sidebar.jsx
"use client"

import { useState, useCallback, memo } from 'react'
import SidebarHeader from './SidebarHeader'
import NavigationMenu from './NavigationMenu'
import LogoutButton from './LogoutButton'
import { useSidebar } from '@/hooks/collapse/useSidebar'
import { Menu } from 'lucide-react'

const COLLAPSED_WIDTH = 80
const EXPANDED_WIDTH = 320

const FloatingMenuButton = memo(({ onClick }) => (
    <button
        onClick={onClick}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-amber-400 text-emerald-950 shadow-lg hover:bg-amber-300 transition-colors"
        aria-label="Mostrar menú"
    >
        <Menu size={24} />
    </button>
))

FloatingMenuButton.displayName = 'FloatingMenuButton'

export default function Sidebar() {
    const {
        isCollapsed,
        handleMouseEnter,
        handleMouseLeave,
        isMobile,
        toggleSidebar,
    } = useSidebar()

    const [isSidebarVisible, setIsSidebarVisible] = useState(true)

    const toggleSidebarVisibility = useCallback(() => {
        setIsSidebarVisible((prev) => !prev)
    }, [])

    const width = isCollapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH

    if (!isSidebarVisible) {
        return <FloatingMenuButton onClick={toggleSidebarVisibility} />
    }

    return (
        <>
            {/* Sidebar FIJO. Ancho animado con CSS puro (150ms snappy).
                contain aísla el repaint. Cero Framer Motion. */}
            <div
                className="fixed top-0 left-0 h-screen z-40 flex flex-col shadow-xl bg-emerald-900 border-r border-emerald-800"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                style={{
                    width,
                    contain: 'layout style paint',
                    overflow: 'hidden',
                    transition: 'width 150ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
            >
                <div className="flex-1 flex flex-col min-w-0">
                    <SidebarHeader isCollapsed={isCollapsed} />

                    <div
                        className={`flex-1 ${isCollapsed
                            ? 'overflow-y-auto overflow-x-hidden'
                            : 'overflow-y-auto'
                            }`}
                    >
                        <div className={isCollapsed ? 'py-1' : 'py-3'}>
                            <NavigationMenu isCollapsed={isCollapsed} />
                        </div>
                    </div>

                    <div
                        className={`border-t border-emerald-800 bg-emerald-950 ${isCollapsed ? 'p-1' : 'p-2'
                            }`}
                    >
                        <LogoutButton isCollapsed={isCollapsed} />
                    </div>
                </div>
            </div>

            {/* Botón flotante en móvil cuando está colapsado */}
            {isMobile && isCollapsed && (
                <FloatingMenuButton onClick={toggleSidebar} />
            )}

            {/* Overlay para móvil */}
            {isMobile && !isCollapsed && (
                <div
                    onClick={handleMouseLeave}
                    className="fixed inset-0 bg-black/50 z-30"
                    style={{ backdropFilter: 'blur(2px)' }}
                />
            )}
        </>
    )
}