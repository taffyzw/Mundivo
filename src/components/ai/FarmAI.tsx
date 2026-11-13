import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Image as ImageIcon,
  Trash2,
  AlertCircle,
  HelpCircle,
  X,
  Loader2,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyTextToClipboard } from '../../lib/clipboard';
import { SUGGESTED_FARM_AI_QUESTIONS } from '../../data/mockData';

export const FarmAI: React.FC = () => {
  const { aiMessages, isAiLoading, sendAiMessage, clearAiChat, showToast, currentUser } = useApp();
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [aiMessages, isAiLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!inputText.trim() && !selectedImage) || isAiLoading) return;

    const textToSend = inputText.trim();
    const imageToSend = selectedImage || undefined;

    setInputText('');
    setSelectedImage(null);

    await sendAiMessage(textToSend, imageToSend);
  };

  const handlePromptClick = (question: string) => {
    setInputText(question);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image must be under 5MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        showToast('Crop image attached. Ask Farm AI to diagnose the condition.', 'info');
      };
      reader.readAsDataURL(file);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    void copyTextToClipboard(text).then((copied) => {
      if (!copied) {
        showToast('Clipboard access is unavailable in this browser.', 'info');
        return;
      }
      setCopiedId(id);
      showToast('Advisory text copied', 'info');
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div id="farm-ai-page" className="max-w-4xl mx-auto w-full flex flex-col h-[calc(100vh-140px)] sm:h-[calc(100vh-120px)] p-2 sm:p-4">
      {/* Top Header Card */}
      <div className="bg-white rounded-[28px] border border-gray-200 p-4 mb-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1B4332] text-white flex items-center justify-center shadow-xs">
            <Bot size={22} className="text-[#81B29A]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-[#1B4332] flex items-center gap-1.5">
                <span>Farm AI</span>
                <span className="bg-[#E9EDC9] text-[#1B4332] border border-[#81B29A]/40 text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full">
                  Gemini Agronomy
                </span>
              </h2>
            </div>
            <p className="text-xs text-stone-500 font-medium hidden sm:block">
              Intelligent agricultural advisory tuned for Zimbabwean soil, climate & crop conditions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="clear-ai-chat-btn"
            onClick={clearAiChat}
            className="p-2.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-[#F1F3EC] transition-colors text-xs flex items-center gap-1 font-bold"
            title="Clear Chat History"
          >
            <Trash2 size={16} />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto bg-[#F8F9F4] rounded-[28px] border border-gray-200 p-3 sm:p-5 space-y-4 shadow-inner">
        {aiMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-2xl shrink-0 flex items-center justify-center text-xs font-bold shadow-xs ${
                  isUser
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-[#2D312E] text-white'
                }`}
              >
                {isUser ? <User size={15} /> : <Bot size={16} className="text-[#81B29A]" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`relative max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 text-xs sm:text-sm shadow-sm ${
                  isUser
                    ? 'bg-[#1B4332] text-white rounded-tr-xs'
                    : 'bg-white text-[#2D312E] border border-gray-200 rounded-tl-xs'
                }`}
              >
                {/* Optional Attached Image */}
                {msg.image && (
                  <div className="mb-2.5 rounded-xl overflow-hidden max-h-48 border border-white/20">
                    <img src={msg.image} alt="Crop upload" className="w-full h-full object-cover" />
                  </div>
                )}

                {/* Message Content formatted with line breaks and markdown look */}
                <div className="space-y-1.5 leading-relaxed whitespace-pre-wrap font-normal">
                  {msg.text.split('\n').map((line, idx) => {
                    if (line.startsWith('### ')) {
                      return (
                        <h4 key={idx} className="font-black text-[#1B4332] text-sm sm:text-base mt-2 mb-1">
                          {line.replace('### ', '')}
                        </h4>
                      );
                    }
                    if (line.startsWith('- **') || line.startsWith('1. **')) {
                      return (
                        <p key={idx} className="pl-2">
                          <strong className={isUser ? 'text-white' : 'text-[#1B4332]'}>
                            {line.split('**')[1]}
                          </strong>
                          {line.split('**')[2] || ''}
                        </p>
                      );
                    }
                    return <p key={idx}>{line}</p>;
                  })}
                </div>

                {/* Footer Time & Copy */}
                <div
                  className={`flex items-center justify-between mt-2 pt-1.5 border-t text-[10px] ${
                    isUser ? 'border-white/20 text-[#E9EDC9]' : 'border-gray-100 text-stone-400'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      onClick={() => copyToClipboard(msg.text, msg.id)}
                      className="hover:text-stone-700 flex items-center gap-1 transition-colors font-semibold"
                      title="Copy advice"
                    >
                      {copiedId === msg.id ? <Check size={12} className="text-[#1B4332]" /> : <Copy size={12} />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isAiLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-2xl bg-[#1B4332] text-white flex items-center justify-center shadow-xs">
              <Bot size={16} className="text-[#81B29A]" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-xs p-4 shadow-sm flex items-center gap-2 text-xs text-stone-600 font-medium">
              <Loader2 size={16} className="animate-spin text-[#1B4332]" />
              <span>Analyzing agronomy data & formulating recommendation...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions Carousel / Chips */}
      <div className="py-2.5 overflow-x-auto no-scrollbar flex items-center gap-2 shrink-0">
        <span className="text-[11px] font-black text-stone-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle size={13} className="text-[#D4A373]" />
          <span>Quick Ask:</span>
        </span>
        {SUGGESTED_FARM_AI_QUESTIONS.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handlePromptClick(q)}
            className="shrink-0 text-xs px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F1F3EC] border border-gray-200 text-[#2D312E] hover:text-[#1B4332] transition-colors shadow-2xs font-bold"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form & Image Preview */}
      <div className="bg-white rounded-[28px] border border-gray-200 p-2 sm:p-3 shadow-md space-y-2">
        {/* Attached Image Preview */}
        {selectedImage && (
          <div className="relative inline-block border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
            <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover" />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-1 right-1 p-0.5 bg-black/70 text-white rounded-full hover:bg-black"
            >
              <X size={12} />
            </button>
          </div>
        )}

        <form onSubmit={handleSend} className="flex items-center gap-2">
          {/* File Upload Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageSelect}
            accept="image/*"
            className="hidden"
          />

          <button
            type="button"
            id="attach-crop-photo-btn"
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl border border-gray-200 text-stone-500 hover:text-[#1B4332] hover:bg-[#F1F3EC] transition-colors"
            title="Attach Crop Photo for Disease Diagnosis"
          >
            <ImageIcon size={18} />
          </button>

          <input
            id="farm-ai-query-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask about maize diseases, fertilizer schedules, broiler feeding..."
            className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm text-[#2D312E] bg-[#F8F9F4] rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#1B4332] focus:bg-white font-medium"
          />

          <button
            type="submit"
            id="send-farm-ai-btn"
            disabled={(!inputText.trim() && !selectedImage) || isAiLoading}
            className="p-2.5 sm:px-5 sm:py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#153427] text-white font-black text-xs sm:text-sm shadow-md shadow-[#1B4332]/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
          >
            <Send size={16} />
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        </form>

        {/* Disclaimer Footer */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-400 text-center font-medium">
          <AlertCircle size={12} className="text-[#E07A5F] shrink-0" />
          <span>Farm AI guidance does not replace physical inspection by certified Agritex field officers.</span>
        </div>
      </div>
    </div>
  );
};
