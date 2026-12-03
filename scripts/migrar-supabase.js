// scripts/migrar-supabase.js
const fs = require('fs')
const path = require('path')

const SRC = path.join(__dirname, '..', 'src')

function walk(dir) {
    const files = []
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) files.push(...walk(full))
        else if (/\.(js|jsx)$/.test(entry.name)) files.push(full)
    }
    return files
}

let cambiados = 0
for (const file of walk(SRC)) {
    let content = fs.readFileSync(file, 'utf8')
    if (!content.includes("import { supabase } from '@/lib/supabase/client'")) continue

    // 1. Cambiar el import
    content = content.replace(
        "import { supabase } from '@/lib/supabase/client'",
        "import { createClient } from '@/lib/supabase/client'"
    )

    // 2. Insertar `const supabase = createClient()` después del primer import
    //    (después de la última línea de imports, antes del primer código)
    const lines = content.split('\n')
    let lastImportIdx = -1
    for (let i = 0; i < lines.length; i++) {
        if (/^import\s/.test(lines[i]) || /^} from\s/.test(lines[i])) {
            lastImportIdx = i
        }
    }
    if (lastImportIdx !== -1) {
        lines.splice(lastImportIdx + 1, 0, '', 'const supabase = createClient()')
        content = lines.join('\n')
    }

    fs.writeFileSync(file, content, 'utf8')
    cambiados++
    console.log('✓', path.relative(SRC, file))
}

console.log(`\n${cambiados} archivos migrados`)