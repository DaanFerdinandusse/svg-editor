"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { fabric } from "fabric";
import { Upload, Code, Download, FlipHorizontal, FlipVertical } from "lucide-react";
import SourceCodeModal from "./SourceCodeModal";

// Constants
const CANVAS_DEFAULTS = {
  BACKGROUND_COLOR: "#ffffff",
  DEFAULT_WIDTH: 800,
  DEFAULT_HEIGHT: 600,
} as const;

const SVG_UPLOAD_OFFSETS = {
  INITIAL_LEFT: 50,
  INITIAL_TOP: 50,
  INCREMENT: 30,
} as const;

// Types
interface HistoryState {
  canvasState: string;
}

// Helper Functions
const isMacPlatform = (): boolean => {
  return navigator.platform.toUpperCase().indexOf('MAC') >= 0;
};

const getModifierKey = (event: KeyboardEvent): boolean => {
  return isMacPlatform() ? event.metaKey : event.ctrlKey;
};

const createSVGBlob = (svgString: string): Blob => {
  const completeSvg = svgString.trim().startsWith('<?xml') 
    ? svgString 
    : `<?xml version="1.0" encoding="UTF-8"?>\n${svgString}`;
  
  return new Blob([completeSvg], { type: "image/svg+xml" });
};

const triggerFileDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Main Component
export default function SVGEditor() {
  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isUndoRedoRef = useRef(false);
  
  // UI State
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [sourceCode, setSourceCode] = useState("");
  
  // History State
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Canvas Initialization
  useEffect(() => {
    if (!canvasRef.current || !canvasContainerRef.current) return;

    const containerWidth = canvasContainerRef.current.clientWidth;
    const containerHeight = canvasContainerRef.current.clientHeight;
    
    const canvas = new fabric.Canvas(canvasRef.current, {
      width: containerWidth,
      height: containerHeight,
      backgroundColor: CANVAS_DEFAULTS.BACKGROUND_COLOR,
    });

    fabricCanvasRef.current = canvas;

    // Save initial canvas state to history
    const initialState = JSON.stringify(canvas.toJSON());
    setHistory([{ canvasState: initialState }]);
    setHistoryIndex(0);

    // Setup selection event handlers
    const handleSelectionCreated = (e: fabric.IEvent) => {
      setSelectedObject(e.selected?.[0] || null);
    };

    const handleSelectionUpdated = (e: fabric.IEvent) => {
      setSelectedObject(e.selected?.[0] || null);
    };

    const handleSelectionCleared = () => {
      setSelectedObject(null);
    };

    canvas.on("selection:created", handleSelectionCreated);
    canvas.on("selection:updated", handleSelectionUpdated);
    canvas.on("selection:cleared", handleSelectionCleared);

    // Setup resize handler
    const updateCanvasSize = () => {
      if (!canvasContainerRef.current || !fabricCanvasRef.current) return;
      
      const newWidth = canvasContainerRef.current.clientWidth;
      const newHeight = canvasContainerRef.current.clientHeight;
      
      fabricCanvasRef.current.setDimensions({
        width: newWidth,
        height: newHeight,
      });
      fabricCanvasRef.current.renderAll();
    };

    window.addEventListener("resize", updateCanvasSize);

    // Cleanup
    return () => {
      window.removeEventListener("resize", updateCanvasSize);
      canvas.dispose();
    };
  }, []);

  // History Management (Undo/Redo)
  const saveHistory = useCallback(() => {
    if (!fabricCanvasRef.current || isUndoRedoRef.current) return;

    const canvasState = JSON.stringify(fabricCanvasRef.current.toJSON());
    
    setHistoryIndex((prevIndex) => {
      setHistory((previousHistory) => {
        // Clear any future history when a new action is performed
        const truncatedHistory = previousHistory.slice(0, prevIndex + 1);
        return [...truncatedHistory, { canvasState }];
      });
      return prevIndex + 1;
    });
  }, []);

  const loadHistoryState = useCallback((state: HistoryState, newIndex: number) => {
    if (!fabricCanvasRef.current) return;

    isUndoRedoRef.current = true;

    fabricCanvasRef.current.loadFromJSON(state.canvasState, () => {
      fabricCanvasRef.current?.renderAll();
      setHistoryIndex(newIndex);
      isUndoRedoRef.current = false;
    });
  }, []);

  const undo = useCallback(() => {
    const canUndoAction = historyIndex > 0 && fabricCanvasRef.current;
    if (!canUndoAction) return;

    const previousIndex = historyIndex - 1;
    const previousState = history[previousIndex];

    if (previousState) {
      loadHistoryState(previousState, previousIndex);
    }
  }, [history, historyIndex, loadHistoryState]);

  const redo = useCallback(() => {
    const canRedoAction = historyIndex < history.length - 1 && fabricCanvasRef.current;
    if (!canRedoAction) return;

    const nextIndex = historyIndex + 1;
    const nextState = history[nextIndex];

    if (nextState) {
      loadHistoryState(nextState, nextIndex);
    }
  }, [history, historyIndex, loadHistoryState]);

  // Setup keyboard shortcuts for undo/redo and delete
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const modifierKey = getModifierKey(event);

      const isUndoShortcut = modifierKey && event.key === 'z' && !event.shiftKey;
      const isRedoShortcut = (modifierKey && event.key === 'y') || 
                             (modifierKey && event.shiftKey && event.key === 'z');
      const isDeleteKey = event.key === 'Backspace' || event.key === 'Delete';

      if (isUndoShortcut) {
        event.preventDefault();
        undo();
      }
      
      if (isRedoShortcut) {
        event.preventDefault();
        redo();
      }

      if (isDeleteKey && selectedObject && fabricCanvasRef.current) {
        event.preventDefault();
        const activeObject = fabricCanvasRef.current.getActiveObject();
        if (activeObject) {
          fabricCanvasRef.current.remove(activeObject);
          fabricCanvasRef.current.discardActiveObject();
          fabricCanvasRef.current.renderAll();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selectedObject]);

  // Track canvas modifications and save to history
  useEffect(() => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    
    const handleCanvasModification = () => {
      saveHistory();
    };

    const modificationEvents = ['object:modified', 'object:added', 'object:removed'];
    
    modificationEvents.forEach(event => {
      canvas.on(event, handleCanvasModification);
    });

    return () => {
      modificationEvents.forEach(event => {
        canvas.off(event, handleCanvasModification);
      });
    };
  }, [saveHistory]);


  // File Upload Handlers
  const loadSVGToCanvas = (svgString: string, fileIndex: number) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fabric.loadSVGFromString(svgString, (objects: any, options: any) => {
      const svgGroup = fabric.util.groupSVGElements(objects, options);
      
      // Position each SVG with offset to prevent overlap
      const leftPosition = SVG_UPLOAD_OFFSETS.INITIAL_LEFT + fileIndex * SVG_UPLOAD_OFFSETS.INCREMENT;
      const topPosition = SVG_UPLOAD_OFFSETS.INITIAL_TOP + fileIndex * SVG_UPLOAD_OFFSETS.INCREMENT;
      
      svgGroup.set({
        left: leftPosition,
        top: topPosition,
        originX: "left",
        originY: "top",
      });

      fabricCanvasRef.current?.add(svgGroup);
      fabricCanvasRef.current?.setActiveObject(svgGroup);
      fabricCanvasRef.current?.renderAll();
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || !fabricCanvasRef.current) return;

    const svgFiles = Array.from(files).filter(file => file.type === "image/svg+xml");

    svgFiles.forEach((file, index) => {
      const reader = new FileReader();
      
      reader.onload = (readerEvent) => {
        const svgString = readerEvent.target?.result as string;
        loadSVGToCanvas(svgString, index);
      };
      
      reader.readAsText(file);
    });

    // Reset file input to allow re-uploading the same file
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  // Transform Handlers
  const handleFlipHorizontal = () => {
    if (!selectedObject) return;
    
    selectedObject.set("flipX", !selectedObject.flipX);
    fabricCanvasRef.current?.renderAll();
    saveHistory();
  };

  const handleFlipVertical = () => {
    if (!selectedObject) return;
    
    selectedObject.set("flipY", !selectedObject.flipY);
    fabricCanvasRef.current?.renderAll();
    saveHistory();
  };

  // SVG Export & Source Code Handlers
  const hasCanvasObjects = (): boolean => {
    if (!fabricCanvasRef.current) return false;
    return fabricCanvasRef.current.getObjects().length > 0;
  };

  const generateCanvasSVG = (): string => {
    if (!fabricCanvasRef.current) return "";
    
    const canvas = fabricCanvasRef.current;
    const width = canvas.width || CANVAS_DEFAULTS.DEFAULT_WIDTH;
    const height = canvas.height || CANVAS_DEFAULTS.DEFAULT_HEIGHT;
    
    const svgString = canvas.toSVG({
      viewBox: {
        x: 0,
        y: 0,
        width: width,
        height: height,
      },
      width: `${width}`,
      height: `${height}`,
    });
    
    return svgString;
  };

  const handleViewSource = () => {
    if (!hasCanvasObjects()) {
      alert("Please upload at least one SVG to the canvas first");
      return;
    }

    const svgString = generateCanvasSVG();
    setSourceCode(svgString);
    setShowSourceModal(true);
  };

  const handleDownload = () => {
    if (!hasCanvasObjects()) {
      alert("Please upload at least one SVG to the canvas first");
      return;
    }

    const svgString = generateCanvasSVG();
    const blob = createSVGBlob(svgString);
    const filename = `canvas-svg-${Date.now()}.svg`;
    
    triggerFileDownload(blob, filename);
  };

  const handleSourceUpdate = (updatedSourceCode: string) => {
    if (!fabricCanvasRef.current) return;

    // Clear canvas and reset background
    fabricCanvasRef.current.clear();
    fabricCanvasRef.current.backgroundColor = CANVAS_DEFAULTS.BACKGROUND_COLOR;

    // Load the updated SVG source code
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fabric.loadSVGFromString(updatedSourceCode, (objects: any) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      objects.forEach((object: any) => {
        fabricCanvasRef.current?.add(object);
      });
      
      fabricCanvasRef.current?.renderAll();
      saveHistory();
    });
  };

  // Render
  return (
    <div className="flex h-screen p-4 gap-4">
      {/* Left Sidebar */}
      <div className="w-72 glass-effect border border-white/20 shadow-2xl rounded-2xl flex flex-col overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-[#2D2D2D] via-[#3D3D3D] to-[#2D2D2D]">
          <h1 className="text-2xl font-bold text-white tracking-tight">SVG Editor</h1>
          <p className="text-[#E9E6E3] text-sm mt-1">Design with precision</p>
        </div>
        
        <div className="flex-1 p-5 flex flex-col gap-2.5 overflow-y-auto">
          <button
            onClick={handleUploadClick}
            className="group flex items-center gap-3 px-4 py-3.5 bg-gradient-to-r from-[#FF6B35] to-[#FF8C5A] text-white rounded-xl hover:shadow-lg hover:shadow-[#FF6B35]/50 transition-all duration-300 w-full font-medium hover:scale-[1.02] active:scale-[0.98]"
          >
            <Upload size={20} className="group-hover:scale-110 transition-transform" />
            Upload SVG
          </button>

          <button
            onClick={handleViewSource}
            className="group flex items-center gap-3 px-4 py-3.5 bg-gradient-to-r from-[#2D2D2D] to-[#3D3D3D] text-white rounded-xl hover:shadow-lg hover:shadow-[#2D2D2D]/50 transition-all duration-300 w-full font-medium hover:scale-[1.02] active:scale-[0.98]"
          >
            <Code size={20} className="group-hover:scale-110 transition-transform" />
            View Source
          </button>

          <button
            onClick={handleDownload}
            className="group flex items-center gap-3 px-4 py-3.5 bg-gradient-to-r from-[#6B6B6B] to-[#7B7B7B] text-white rounded-xl hover:shadow-lg hover:shadow-[#6B6B6B]/50 transition-all duration-300 w-full font-medium hover:scale-[1.02] active:scale-[0.98]"
          >
            <Download size={20} className="group-hover:scale-110 transition-transform" />
            Download SVG
          </button>

          <div className="h-px bg-gradient-to-r from-transparent via-[#E9E6E3] to-transparent my-2" />

          <div className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider px-2 mb-1">
            Transform
          </div>

          <button
            onClick={handleFlipHorizontal}
            disabled={!selectedObject}
            className="group flex items-center gap-3 px-4 py-3 bg-white border-2 border-[#E9E6E3] text-[#2D2D2D] rounded-xl hover:border-[#FF6B35] hover:bg-[#FFF5F0] hover:text-[#FF6B35] transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#E9E6E3] disabled:hover:bg-white disabled:hover:text-[#2D2D2D] w-full font-medium"
          >
            <FlipHorizontal size={18} className="group-hover:scale-110 transition-transform" />
            Flip Horizontal
          </button>

          <button
            onClick={handleFlipVertical}
            disabled={!selectedObject}
            className="group flex items-center gap-3 px-4 py-3 bg-white border-2 border-[#E9E6E3] text-[#2D2D2D] rounded-xl hover:border-[#FF6B35] hover:bg-[#FFF5F0] hover:text-[#FF6B35] transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#E9E6E3] disabled:hover:bg-white disabled:hover:text-[#2D2D2D] w-full font-medium"
          >
            <FlipVertical size={18} className="group-hover:scale-110 transition-transform" />
            Flip Vertical
          </button>
        </div>

        <div className="p-5 border-t border-[#E9E6E3]/50 bg-gradient-to-b from-transparent to-[#F7F5F3]/50">
          <div className="text-xs text-[#6B6B6B] text-center">
            {selectedObject ? (
              <span className="flex items-center justify-center gap-2 text-[#FF6B35] font-medium">
                <span className="w-2 h-2 bg-[#FF6B35] rounded-full animate-pulse" />
                Object selected
              </span>
            ) : (
              <span>No object selected</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col gap-4">
        <div ref={canvasContainerRef} className="flex-1 glass-effect border border-white/20 shadow-2xl rounded-2xl overflow-hidden relative">
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px'
            }}
          />
          <canvas ref={canvasRef} className="relative z-10" />
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".svg,image/svg+xml"
        multiple
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Source Code Modal */}
      {showSourceModal && (
        <SourceCodeModal
          sourceCode={sourceCode}
          onClose={() => setShowSourceModal(false)}
          onUpdate={handleSourceUpdate}
        />
      )}
    </div>
  );
}

