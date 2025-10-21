# SVG Editor

A simple, powerful SVG editor built with Next.js and TypeScript. Upload, edit, and download SVG files with an intuitive drag-and-drop interface.

[![Watch the video](https://cdn.loom.com/sessions/thumbnails/your-video-id-without-query.jpg)](https://www.loom.com/share/0244c385a1f141d5b56afbd51f1de0ab?sid=a6c0d88f-ff82-4a43-9601-86da4a0b086f)


## Features

- 📤 **Upload Multiple SVGs**: Upload one or more SVG files at once
- 🎨 **Interactive Editing**: Drag, resize, rotate, and flip SVGs on canvas
- 💻 **Source Code View**: View and edit the raw SVG source code
- 💾 **Download**: Export your edited SVG files
- 🎯 **Simple UI**: Clean, intuitive interface with minimal controls

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the app.

### Build for Production

```bash
npm run build
npm start
```

## How to Use

1. **Upload SVG Files**: Click the "Upload SVG" button to select one or multiple SVG files
2. **Select and Edit**: Click on any SVG to select it
   - Drag to move the SVG around
   - Use corner handles to resize
   - Use the top center handle to rotate
   - Use flip buttons to flip horizontally or vertically
3. **View/Edit Source**: Click "View Source" to see and edit the SVG code
4. **Download**: Click "Download SVG" to save your edited file

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Canvas Library**: Fabric.js
- **Icons**: Lucide React

## License

MIT

