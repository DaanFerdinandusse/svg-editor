"use client";

import { useState, useEffect } from "react";
import { X, Copy, Check } from "lucide-react";

interface SourceCodeModalProps {
  sourceCode: string;
  onClose: () => void;
  onUpdate: (newSource: string) => void;
}

export default function SourceCodeModal({
  sourceCode,
  onClose,
  onUpdate,
}: SourceCodeModalProps) {
  const [code, setCode] = useState(sourceCode);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCode(sourceCode);
  }, [sourceCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleApply = () => {
    onUpdate(code);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col border border-gray-200/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-gradient-to-r from-[#2D2D2D] via-[#3D3D3D] to-[#2D2D2D]">
          <div>
            <h2 className="text-xl font-bold text-white">SVG Source Code</h2>
            <p className="text-[#E9E6E3] text-sm mt-0.5">View and edit your SVG code</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-xl transition-all duration-200 group"
          >
            <X size={24} className="text-white group-hover:rotate-90 transition-transform duration-200" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-auto">
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full h-full font-mono text-sm bg-[#F7F5F3] border-2 border-[#E9E6E3] rounded-xl p-5 resize-none focus:outline-none focus:border-[#FF6B35] focus:ring-4 focus:ring-[#FF6B35]/10 transition-all"
            spellCheck={false}
            rows={40}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 p-6 border-t border-[#E9E6E3] bg-[#F7F5F3]/50">
          <div className="text-sm text-[#6B6B6B]">
            Edit the code above and click apply to update the canvas
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-5 py-2.5 bg-white border-2 border-[#E9E6E3] text-[#2D2D2D] rounded-xl hover:border-[#6B6B6B] hover:shadow-md transition-all duration-200 font-medium"
            >
              {copied ? (
                <>
                  <Check size={18} className="text-[#FF6B35]" />
                  <span className="text-[#FF6B35]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={18} />
                  Copy
                </>
              )}
            </button>
            <button
              onClick={handleApply}
              className="px-6 py-2.5 bg-gradient-to-r from-[#FF6B35] to-[#FF8C5A] text-white rounded-xl hover:shadow-lg hover:shadow-[#FF6B35]/50 transition-all duration-300 font-medium hover:scale-[1.02] active:scale-[0.98]"
            >
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

