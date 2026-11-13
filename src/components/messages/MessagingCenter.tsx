import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  MessageSquare,
  Search,
  CheckCheck,
  MapPin,
  Calendar,
  ExternalLink,
  ShieldCheck,
  User,
  Paperclip,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MessagingCenter: React.FC = () => {
  const {
    messages,
    activeThreadId,
    setActiveThreadId,
    sendMessage,
    matches,
    currentUser,
    setSelectedOpportunity,
    opportunities,
  } = useApp();

  const [messageInput, setMessageInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Derive conversation list from matches & inquiries
  const threadKeys = Object.keys(messages);
  const currentMessages = activeThreadId ? messages[activeThreadId] || [] : [];

  // Active thread partner metadata
  const activeMatch = matches.find((m) => m.id === activeThreadId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeThreadId) return;

    sendMessage(activeThreadId, messageInput.trim());
    setMessageInput('');
  };

  const handleQuickReply = (text: string) => {
    if (!activeThreadId) return;
    sendMessage(activeThreadId, text);
  };

  return (
    <div
      id="messaging-center-page"
      className="max-w-6xl mx-auto w-full h-[calc(100vh-140px)] sm:h-[calc(100vh-120px)] p-2 sm:p-4 flex flex-col md:flex-row gap-3 overflow-hidden"
    >
      {/* Left Sidebar: Threads List */}
      <div className="w-full md:w-80 lg:w-96 bg-white rounded-[28px] border border-gray-200 shadow-md flex flex-col shrink-0 overflow-hidden">
        {/* Search */}
        <div className="p-4 border-b border-gray-100 space-y-2.5 bg-[#F8F9F4]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#1B4332] flex items-center gap-2">
              <MessageSquare size={18} className="text-[#81B29A]" />
              <span>Communications</span>
            </h2>
            <span className="text-xs bg-[#E9EDC9] text-[#1B4332] border border-[#81B29A]/30 px-2.5 py-0.5 rounded-full font-black">
              {threadKeys.length} Threads
            </span>
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-gray-200 bg-white text-[#2D312E] focus:outline-hidden focus:ring-2 focus:ring-[#1B4332] font-medium"
            />
          </div>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold leading-snug text-amber-800">
            Messages are saved on this device until live messaging delivery is connected.
          </p>
        </div>

        {/* Thread Item List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {threadKeys.map((threadKey) => {
            const threadMsgs = messages[threadKey] || [];
            const lastMsg = threadMsgs[threadMsgs.length - 1];
            const matchInfo = matches.find((m) => m.id === threadKey);

            const title = matchInfo
              ? currentUser.role === 'farmer'
                ? matchInfo.investorName
                : matchInfo.farmName
              : threadKey.replace('inquiry_', 'Market Inquiry #');

            const subtitle = matchInfo
              ? matchInfo.farmName
              : 'Ag Produce Inquiry';

            const avatar = matchInfo
              ? currentUser.role === 'farmer'
                ? matchInfo.investorAvatar
                : matchInfo.farmerAvatar
              : '/images/demo/people/zimbabwean-horticulture-farmer.webp';

            const searchText = `${title} ${subtitle} ${lastMsg?.text || ''}`.toLowerCase();
            if (searchFilter.trim() && !searchText.includes(searchFilter.trim().toLowerCase())) {
              return null;
            }

            const isSelected = activeThreadId === threadKey;

            return (
              <div
                key={threadKey}
                id={`thread-item-${threadKey}`}
                onClick={() => setActiveThreadId(threadKey)}
                className={`p-3.5 sm:p-4 flex items-start gap-3 cursor-pointer transition-colors ${
                  isSelected ? 'bg-[#E9EDC9]/50 border-l-4 border-[#1B4332]' : 'hover:bg-[#F8F9F4]'
                }`}
              >
                <img
                  src={avatar}
                  alt={title}
                  className="w-11 h-11 rounded-full object-cover shrink-0 border border-gray-200"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="text-xs sm:text-sm font-bold text-[#2D312E] truncate">{title}</h4>
                    <span className="text-[10px] text-stone-400 shrink-0 font-medium">
                      {lastMsg ? lastMsg.timestamp : 'Active'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#1B4332] font-black truncate mb-1">
                    {subtitle}
                  </p>
                  <p className="text-xs text-stone-500 font-medium truncate">
                    {lastMsg ? lastMsg.text : 'No messages yet'}
                  </p>
                </div>
              </div>
            );
          })}

          {threadKeys.length === 0 && (
            <div className="p-8 text-center text-xs text-stone-400 space-y-2 font-medium">
              <MessageSquare size={28} className="mx-auto text-stone-300" />
              <p>No active conversations yet.</p>
              <p className="text-[11px]">Swipe opportunities or inquire on marketplace products to start chats.</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Area: Active Chat Window */}
      <div className="flex-1 bg-white rounded-[28px] border border-gray-200 shadow-md flex flex-col overflow-hidden">
        {activeThreadId ? (
          <>
            {/* Chat Header */}
            <div className="p-3.5 sm:p-4 border-b border-gray-100 flex items-center justify-between bg-[#F8F9F4]">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={
                      activeMatch
                        ? currentUser.role === 'farmer'
                          ? activeMatch.investorAvatar
                          : activeMatch.farmerAvatar
                        : '/images/demo/people/zimbabwean-horticulture-farmer.webp'
                    }
                    alt="Partner"
                    className="w-10 h-10 rounded-full object-cover border border-gray-300"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#81B29A] rounded-full ring-2 ring-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black text-[#1B4332]">
                      {activeMatch
                        ? currentUser.role === 'farmer'
                          ? activeMatch.investorName
                          : activeMatch.farmName
                        : 'Marketplace Buyer'}
                    </h3>
                  </div>
                  <p className="text-[11px] text-stone-500 font-medium">
                    {activeMatch ? `Matched on ${activeMatch.farmName}` : 'Marketplace Transaction Channel'}
                  </p>
                </div>
              </div>

              {/* View Opp Button */}
              {activeMatch && (
                <button
                  onClick={() => {
                    const opp = opportunities.find((o) => o.id === activeMatch.opportunityId);
                    if (opp) setSelectedOpportunity(opp);
                  }}
                  className="text-xs font-black text-[#1B4332] bg-[#E9EDC9] hover:bg-[#D8DCA8] border border-[#81B29A]/40 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors"
                >
                  <TrendingUp size={14} />
                  <span className="hidden sm:inline">View Farm Plan</span>
                </button>
              )}
            </div>

            {/* Messages Thread Container */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#F8F9F4]/70">
              {currentMessages.map((msg) => {
                const isMe = msg.senderId === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <img
                      src={msg.senderAvatar}
                      alt={msg.senderName}
                      className="w-7 h-7 rounded-full object-cover shrink-0 mb-1 border border-gray-200"
                    />

                    <div
                      className={`max-w-[80%] sm:max-w-[70%] rounded-[20px] p-3.5 text-xs sm:text-sm shadow-sm space-y-1.5 ${
                        isMe
                          ? 'bg-[#1B4332] text-white rounded-br-xs'
                          : 'bg-white text-[#2D312E] border border-gray-200 rounded-bl-xs'
                      }`}
                    >
                      {/* Attached Opportunity Reference Card */}
                      {msg.opportunityReference && (
                        <div
                          className={`p-2.5 rounded-xl text-xs mb-2 ${
                            isMe ? 'bg-white/15 text-[#E9EDC9]' : 'bg-[#F8F9F4] text-[#1B4332]'
                          }`}
                        >
                          <span className="font-bold block">Opportunity Reference</span>
                          <span className="text-[11px] block font-medium">
                            Target: ${msg.opportunityReference.amount.toLocaleString()} • {msg.opportunityReference.title}
                          </span>
                        </div>
                      )}

                      <p className="whitespace-pre-wrap leading-relaxed font-medium">{msg.text}</p>

                      <div
                        className={`flex items-center justify-end gap-1 text-[10px] ${
                          isMe ? 'text-[#E9EDC9]' : 'text-stone-400'
                        }`}
                      >
                        <span className="font-medium">{msg.timestamp}</span>
                        {isMe && <CheckCheck size={13} className="text-[#E9EDC9]" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Action Chips */}
            <div className="px-3.5 py-2.5 bg-[#F8F9F4] border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-black text-stone-400 uppercase tracking-wider shrink-0">
                Quick Prompts:
              </span>
              {[
                'Can you share your Agritex soil test report?',
                'Let us schedule a physical farm visit.',
                'What is your expected dispatch timeframe?',
                'Drafting the term sheet for mutual review.',
              ].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickReply(chip)}
                  className="shrink-0 text-[11px] px-3 py-1 rounded-full bg-white hover:bg-[#E9EDC9] border border-gray-200 text-[#2D312E] hover:text-[#1B4332] transition-colors font-medium shadow-2xs"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Message Input Box */}
            <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-gray-200 flex items-center gap-2">
              <input
                id="chat-message-input"
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Type your message, query or milestone update..."
                className="flex-1 px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9F4] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B4332] text-[#2D312E] font-medium"
              />
              <button
                type="submit"
                id="send-chat-message-btn"
                disabled={!messageInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#153427] disabled:opacity-40 text-white font-bold text-xs sm:text-sm shadow-md flex items-center gap-1.5 transition-colors"
              >
                <Send size={15} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-400 space-y-3 font-medium">
            <MessageSquare size={40} className="text-stone-300" />
            <h3 className="text-base font-bold text-[#1B4332]">Select a Conversation</h3>
            <p className="text-xs text-stone-500 max-w-xs">
              Choose an active match or marketplace inquiry from the left sidebar to coordinate agricultural deals.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
