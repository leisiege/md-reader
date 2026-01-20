# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A lightweight Markdown reader application built with Tauri (Rust) and vanilla JavaScript. The app is designed for minimal size (~2-3MB) and fast startup time (<100ms), with Windows file association support for `.md` files.

## Commands

### Development
```bash
npm run dev        # Start Tauri development server
```

### Build
```bash
npm run build      # Build production release (output: src-tauri/target/release/)
```

### Tauri CLI
```bash
npm run tauri <args>  # Pass arguments directly to Tauri CLI
```

## Architecture

### Backend (Rust/Tauri)
- **Entry point**: `src-tauri/src/main.rs`
- **Tauri commands** (exposed to frontend via `invoke()`):
  - `read_markdown_file(path: Option<String>)` - Reads markdown file content, returns default welcome text if path is None
  - `get_initial_file()` - Checks command line args for file passed via file association
  - `get_file_name(path: String)` - Extracts filename from path for display

The backend is deliberately minimal - file I/O only. No markdown parsing happens in Rust.

### Frontend (Vanilla JavaScript)

**Class hierarchy and responsibilities:**

1. **`MarkdownReader`** (`src/scripts/app.js`) - Main application controller
   - Initializes `MarkdownRenderer` and `TOCManager`
   - Manages theme state (persisted to localStorage)
   - Handles file loading via Tauri commands or browser File API (dev mode)
   - Sets up drag-and-drop file handling
   - Delegates rendering to `MarkdownRenderer.render()`

2. **`MarkdownRenderer`** (`src/scripts/renderer.js`) - Markdown parsing and rendering
   - Configures marked.js (custom heading renderer adds IDs for TOC linking)
   - Integrates highlight.js for code syntax highlighting
   - Integrates KaTeX for math formulas (`$...$` inline, `$$...$$` or `\[...\]` block)
   - Auto-generates TOC from document headings
   - Sets up IntersectionObserver for scroll-spy (active TOC highlighting)
   - Swaps highlight.js theme CSS when app theme changes

3. **`TOCManager`** (`src/scripts/toc.js`) - Sidebar UI control
   - Toggles sidebar open/closed state
   - Binds keyboard shortcut (Escape to close sidebar)

### Communication Flow

```
User opens file → Tauri (get_initial_file) → app.js (loadFile)
                                              ↓
                              Tauri (read_markdown_file) → renderer.render()
                                                              ↓
                              marked.parse() → generateTOC() → dispatch 'markdown-rendered' event
                                                              ↓
                                              app.js sets up scroll spy
```

### CSS Architecture

- **`base.css`** - Layout (flexbox), sidebar/toolbar structure, scrollbar styling
- **`theme.css`** - CSS variables for light/dark themes (uses `[data-theme="dark"]` attribute)
- **`markdown.css`** - GitHub-flavored markdown element styles

Themes use CSS variables prefixed with `--theme-` (e.g., `--theme-bg`, `--theme-text`). The theme toggle sets `document.body.setAttribute('data-theme', theme)`.

### External Libraries (CDN in development)

- **marked.js** - Markdown parsing
- **highlight.js** - Code syntax highlighting (theme CSS swapped via `#hljs-theme` link element)
- **KaTeX** - Math formula rendering

For production, these should be bundled locally to avoid CDN dependencies.

## Build Optimization

`src-tauri/Cargo.toml` configures release profile for minimal size:
```
[profile.release]
opt-level = "z"     # Optimize for size
lto = true          # Link-time optimization
strip = true        # Remove debug symbols
panic = "abort"     # Reduces binary size
```

## File Association

Windows file associations for `.md`, `.markdown`, `.mdown`, `.mkd`, `.mkdn` are configured in `src-tauri/tauri.conf.json` under `bundle.windows.fileAssociations`. The backend checks `env::args().nth(1)` to detect files opened via double-click.

## Key Design Decisions

1. **Vanilla JS over frameworks** - Zero dependencies, minimal bundle size
2. **Rust backend only for file I/O** - All markdown rendering happens client-side
3. **CDN libraries in development** - For faster iteration; bundle for production
4. **localStorage for theme persistence** - Simple, no backend state needed
5. **Custom event `markdown-rendered`** - Decouples renderer from scroll-spy setup
