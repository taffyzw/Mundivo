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
import { supabase } from '../../lib/supabase';
import { SUGGESTED_FARM_AI_QUESTIONS } from '../../data/mockData';

export const FarmAI: React.FC = () => {
  const {
    aiMessages,
    isAiLoading,
    sendAiMessage,
    clearAiChat,
    showToast,
    currentUser,
    isAuthenticated,
    setIsAuthModalOpen,
    setActiveTab,
    completeOnboarding,
    saveFarmerProfile,
    saveInvestorProfile,
  } = useApp();
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [wizardKind, setWizardKind] = useState<'farmer' | 'investor' | 'update-farm' | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [wizardData, setWizardData] = useState<Record<string, unknown>>({});
  const [wizardMessages, setWizardMessages] = useState<{ id: string; sender: 'user' | 'ai'; text: string; timestamp: string }[]>([]);
  const [wizardConfirming, setWizardConfirming] = useState(false);
  const [wizardBusy, setWizardBusy] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const displayMessages = wizardKind ? wizardMessages : aiMessages;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [aiMessages, isAiLoading]);

  const timestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const wizardSteps = wizardKind === 'investor'
    ? [
        { key: 'fullName', question: 'What is your full name?', validate: (value: string) => value.trim().length >= 2 ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter your full name.' } },
        { key: 'phone', question: 'What is your phone number?', validate: (value: string) => /^\\+?[0-9\\s-]{7,}$/.test(value.trim()) ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a valid phone number.' } },
        { key: 'investmentInterests', question: 'What are your investment interests? (comma-separated)', validate: (value: string) => value.trim() ? { ok: true, value: value.split(',').map((item) => item.trim()).filter(Boolean) } : { ok: false, error: 'Please enter at least one investment interest.' } },
        { key: 'preferredRegions', question: 'Which agricultural regions do you prefer? (comma-separated)', validate: (value: string) => value.trim() ? { ok: true, value: value.split(',').map((item) => item.trim()).filter(Boolean) } : { ok: false, error: 'Please enter at least one preferred region.' } },
        { key: 'minimumInvestment', question: 'What is your minimum investment in USD?', validate: (value: string) => { const number = Number(value); return Number.isFinite(number) && number >= 0 ? { ok: true, value: number } : { ok: false, error: 'Please enter a valid minimum investment.' }; } },
        { key: 'maximumInvestment', question: 'What is your maximum investment in USD?', validate: (value: string) => { const number = Number(value); return Number.isFinite(number) && number > 0 ? { ok: true, value: number } : { ok: false, error: 'Please enter a valid maximum investment.' }; } },
        { key: 'riskPreference', question: 'What is your risk preference? (Low, Moderate, High)', validate: (value: string) => value.trim() ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a risk preference.' } },
        { key: 'bio', question: 'Please provide a short investor biography.', validate: (value: string) => value.trim().length >= 10 ? { ok: true, value: value.trim() } : { ok: false, error: 'Please provide a longer biography.' } },
      ]
    : [
        { key: 'fullName', question: 'What is your full name?', validate: (value: string) => value.trim().length >= 2 ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter your full name.' } },
        { key: 'phone', question: 'What is your phone number?', validate: (value: string) => /^\\+?[0-9\\s-]{7,}$/.test(value.trim()) ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a valid phone number.' } },
        { key: 'province', question: 'Which province is your farm in?', validate: (value: string) => value.trim() ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a province.' } },
        { key: 'location', question: 'Which district or location is the farm in?', validate: (value: string) => value.trim() ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a location.' } },
        { key: 'farmName', question: 'What is your farm name?', validate: (value: string) => value.trim() ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a farm name.' } },
        { key: 'farmSizeHectares', question: 'What is the farm size in hectares?', validate: (value: string) => { const number = Number(value); return Number.isFinite(number) && number >= 1 ? { ok: true, value: number } : { ok: false, error: 'Please enter a farm size of at least 1 hectare.' }; } },
        { key: 'farmingType', question: 'What is the farm type? (Commercial, Smallholder, Irrigated, etc.)', validate: (value: string) => value.trim() ? { ok: true, value: value.trim() } : { ok: false, error: 'Please enter a farm type.' } },
        { key: 'crops', question: 'Which crops do you grow? (comma-separated)', validate: (value: string) => value.trim() ? { ok: true, value: value.split(',').map((item) => item.trim()).filter(Boolean) } : { ok: false, error: 'Please enter at least one crop.' } },
        { key: 'livestock', question: 'Which livestock do you keep? (comma-separated, or "none")', validate: (value: string) => ({ ok: true, value: value.trim().toLowerCase() === 'none' ? [] : value.split(',').map((item) => item.trim()).filter(Boolean) }) },
        { key: 'landTenure', question: 'What is your land tenure? (99-Year Lease, Title Deed, A2 Offer Letter)', validate: (value: string) => ['99-Year Lease', 'Title Deed', 'A2 Offer Letter'].includes(value.trim()) ? { ok: true, value: value.trim() } : { ok: false, error: 'Please choose one of: 99-Year Lease, Title Deed, A2 Offer Letter.' } },
        { key: 'leaseNumber', question: 'Lease or offer letter number, if any? (type "none" if not applicable)', validate: (value: string) => ({ ok: true, value: value.trim().toLowerCase() === 'none' ? '' : value.trim() }) },
        { key: 'fundingRequired', question: 'Funding required in USD? (minimum 1000)', validate: (value: string) => { const number = Number(value); return Number.isFinite(number) && number >= 1000 ? { ok: true, value: number } : { ok: false, error: 'Please enter a funding target of at least $1,000.' }; } },
        { key: 'projectedReturnPercent', question: 'Projected return percentage? (5-40)', validate: (value: string) => { const number = Number(value); return Number.isFinite(number) && number >= 5 && number <= 40 ? { ok: true, value: number } : { ok: false, error: 'Please enter a projected return between 5% and 40%.' }; } },
        { key: 'expectedDurationMonths', question: 'Expected duration in months? (3-36)', validate: (value: string) => { const number = Number(value); return Number.isFinite(number) && number >= 3 && number <= 36 ? { ok: true, value: number } : { ok: false, error: 'Please enter a duration between 3 and 36 months.' }; } },
        { key: 'purpose', question: 'Describe your farming activities and funding purpose.', validate: (value: string) => value.trim().length >= 10 ? { ok: true, value: value.trim() } : { ok: false, error: 'Please provide a longer description.' } },
      ];

  const startWizard = (kind: 'farmer' | 'investor' | 'update-farm') => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      showToast('Please sign in before using Mundi onboarding.', 'info');
      return;
    }
    if ((kind === 'farmer' || kind === 'update-farm') && currentUser.role !== 'farmer') {
      showToast('Switch to a farmer account to use farmer onboarding.', 'warning');
      return;
    }
    if (kind === 'investor' && currentUser.role !== 'investor') {
      showToast('Switch to an investor account to use investor onboarding.', 'warning');
      return;
    }

    setWizardKind(kind);
    setWizardStep(0);
    setWizardData({});
    setWizardConfirming(false);
    setWizardBusy(false);
    setWizardMessages([]);
  };

  const cancelWizard = () => {
    setWizardKind(null);
    setWizardMessages([]);
    setWizardData({});
    setWizardStep(0);
    setWizardConfirming(false);
    setWizardBusy(false);
    showToast('Mundi onboarding cancelled.', 'info');
  };

  const submitWizardAnswer = async (answer: string) => {
    const trimmed = answer.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'cancel') {
      cancelWizard();
      return;
    }

    const userMessage = { id: `wizard-user-${Date.now()}`, sender: 'user' as const, text: trimmed, timestamp: timestamp() };
    setWizardMessages((prev) => [...prev, userMessage]);

    if (wizardConfirming) {
      if (trimmed.toLowerCase() !== 'confirm') {
        setWizardMessages((prev) => [...prev, { id: `wizard-ai-${Date.now()}`, sender: 'ai', text: 'Type "confirm" to save, or "cancel" to stop.', timestamp: timestamp() }]);
        return;
      }

      setWizardBusy(true);
      try {
        const nameParts = String(wizardData.fullName || currentUser.name || '').trim().split(/\\s+/).filter(Boolean);
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ');

        await supabase.from('profiles').update({
          first_name: firstName || undefined,
          last_name: lastName || undefined,
          phone: wizardData.phone ? String(wizardData.phone) : undefined,
        }).eq('id', currentUser.id);

        if (wizardKind === 'investor') {
          const result = await saveInvestorProfile({
            investmentInterests: Array.isArray(wizardData.investmentInterests) ? wizardData.investmentInterests as string[] : [],
            preferredRegions: Array.isArray(wizardData.preferredRegions) ? wizardData.preferredRegions as string[] : [],
            minimumInvestment: Number(wizardData.minimumInvestment || 0),
            maximumInvestment: Number(wizardData.maximumInvestment || 0),
            riskPreference: String(wizardData.riskPreference || ''),
            bio: String(wizardData.bio || ''),
          });
          if (!result.success) throw new Error(result.error || 'Investor preferences could not be saved.');
          const onboarding = await completeOnboarding();
          if (!onboarding.success) throw new Error(onboarding.error || 'Onboarding could not be confirmed.');
          setWizardMessages((prev) => [...prev, { id: `wizard-ai-${Date.now()}`, sender: 'ai', text: 'Your investor preferences have been saved. Welcome to MUNDIVO.', timestamp: timestamp() }]);
          setTimeout(() => setActiveTab('discover'), 1200);
        } else {
          const result = await saveFarmerProfile({
            farmName: String(wizardData.farmName || ''),
            location: String(wizardData.location || ''),
            province: String(wizardData.province || ''),
            farmSizeHa: Number(wizardData.farmSizeHectares || 0),
            landTenure: String(wizardData.landTenure || '99-Year Lease') as any,
            leaseNumber: String(wizardData.leaseNumber || ''),
            crops: Array.isArray(wizardData.crops) ? wizardData.crops as string[] : [],
            fundingRequired: Number(wizardData.fundingRequired || 1000),
            projectedReturnPercent: Number(wizardData.projectedReturnPercent || 5),
            expectedDurationMonths: Number(wizardData.expectedDurationMonths || 3),
            purpose: String(wizardData.purpose || ''),
            experienceYears: 0,
            farmingType: String(wizardData.farmingType || 'Commercial') as any,
            livestock: Array.isArray(wizardData.livestock) ? wizardData.livestock as string[] : [],
            description: String(wizardData.purpose || ''),
            uniqueFeatures: [],
            images: [],
            documents: [],
            totalRaised: 0,
            activeOpportunitiesCount: 0,
          });
          if (!result.success) throw new Error(result.error || 'Farm profile could not be saved.');
          if (result.warning) showToast(result.warning, 'warning');
          const onboarding = await completeOnboarding();
          if (!onboarding.success) throw new Error(onboarding.error || 'Farm onboarding could not be confirmed.');
          setWizardMessages((prev) => [...prev, { id: `wizard-ai-${Date.now()}`, sender: 'ai', text: 'Your farm profile has been saved. Welcome to MUNDIVO.', timestamp: timestamp() }]);
          setTimeout(() => setActiveTab('farmer-dashboard'), 1200);
        }

        setWizardKind(null);
        setWizardConfirming(false);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'We could not save your information.';
        setWizardMessages((prev) => [...prev, { id: `wizard-ai-${Date.now()}`, sender: 'ai', text: message, timestamp: timestamp() }]);
      } finally {
        setWizardBusy(false);
      }
      return;
    }

    const step = wizardSteps[wizardStep];
    const validation = step.validate(trimmed);
    if (!validation.ok) {
      setWizardMessages((prev) => [...prev, {
        id: `wizard-ai-${Date.now()}`,
        sender: 'ai',
        text: 'error' in validation ? validation.error : 'Validation failed.',
        timestamp: timestamp(),
      }]);
      return;
    }

    const nextData = { ...wizardData, [step.key]: validation.value };
    const nextStep = wizardStep + 1;
    setWizardData(nextData);

    if (nextStep >= wizardSteps.length) {
      const summary = wizardKind === 'investor'
        ? `Please review your investor profile:\\n- Name: ${nextData.fullName}\\n- Phone: ${nextData.phone}\\n- Interests: ${Array.isArray(nextData.investmentInterests) ? nextData.investmentInterests.join(', ') : ''}\\n- Regions: ${Array.isArray(nextData.preferredRegions) ? nextData.preferredRegions.join(', ') : ''}\\n- Minimum investment: $${nextData.minimumInvestment}\\n- Maximum investment: $${nextData.maximumInvestment}\\n- Risk preference: ${nextData.riskPreference}\\n- Biography: ${nextData.bio}\\n\\nType "confirm" to save, or "cancel" to stop.`
        : `Please review your farm profile:\\n- Name: ${nextData.fullName}\\n- Phone: ${nextData.phone}\\n- Province: ${nextData.province}\\n- Location: ${nextData.location}\\n- Farm name: ${nextData.farmName}\\n- Size: ${nextData.farmSizeHectares} ha\\n- Type: ${nextData.farmingType}\\n- Crops: ${Array.isArray(nextData.crops) ? nextData.crops.join(', ') : ''}\\n- Livestock: ${Array.isArray(nextData.livestock) && nextData.livestock.length ? nextData.livestock.join(', ') : 'none'}\\n- Land tenure: ${nextData.landTenure}\\n- Lease/offer number: ${nextData.leaseNumber || 'none'}\\n- Funding required: $${nextData.fundingRequired}\\n- Projected return: ${nextData.projectedReturnPercent}%\\n- Duration: ${nextData.expectedDurationMonths} months\\n- Purpose: ${nextData.purpose}\\n\\nType "confirm" to save, or "cancel" to stop.`;

      setWizardStep(nextStep);
      setWizardConfirming(true);
      setWizardMessages((prev) => [...prev, { id: `wizard-ai-${Date.now()}`, sender: 'ai', text: summary, timestamp: timestamp() }]);
    } else {
      setWizardStep(nextStep);
      setWizardMessages((prev) => [...prev, { id: `wizard-ai-${Date.now()}`, sender: 'ai', text: wizardSteps[nextStep].question, timestamp: timestamp() }]);
    }
  };

  useEffect(() => {
    if (!wizardKind || wizardMessages.length !== 0 || wizardConfirming || wizardBusy) return;
    const firstQuestion = wizardSteps[0]?.question;
    if (!firstQuestion) return;
    setWizardMessages([
      {
        id: `wizard-${Date.now()}`,
        sender: 'ai',
        text: `I will help you ${wizardKind === 'investor' ? 'register as an investor' : wizardKind === 'update-farm' ? 'update your farm profile' : 'register as a farmer'}. I will ask one question at a time. Type "cancel" at any time to stop.\\n\\n${firstQuestion}`,
        timestamp: timestamp(),
      },
    ]);
  }, [wizardKind, wizardMessages.length, wizardConfirming, wizardBusy, wizardSteps]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (wizardKind) {
      const answer = inputText;
      setInputText('');
      await submitWizardAnswer(answer);
      return;
    }
    if ((!inputText.trim() && !selectedImage) || isAiLoading) return;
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
        showToast('Crop image attached. Ask Mundi to diagnose the condition.', 'info');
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
      <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-3 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1B3C2B] text-white flex items-center justify-center shadow-xs">
            <Bot size={22} className="text-[#E5E0CE]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1B3C2B] flex items-center gap-2">
                <span>Mundi</span>
                <span className="bg-[#E5E0CE] text-[#1B3C2B] border border-[#6F8B5E]/40 text-[9px] uppercase font-black tracking-[0.12em] px-2.5 py-1 rounded-full">
                  AI Agronomy
                </span>
              </h2>
            </div>
            <p className="text-xs text-stone-500 font-medium hidden sm:block">
              Practical field guidance for Zimbabwean soil, climate and crop conditions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="clear-ai-chat-btn"
            onClick={clearAiChat}
            className="p-2.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-[#EFEADF] transition-colors text-xs flex items-center gap-1 font-bold"
            title="Clear Chat History"
          >
            <Trash2 size={16} />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Onboarding quick actions */}
      <div className="flex flex-wrap gap-2 mb-3">
        <button type="button" onClick={() => startWizard('farmer')} className="text-xs px-3 py-1.5 rounded-full bg-white border border-gray-200 text-[#1B3C2B] font-bold hover:bg-[#EFEADF]">Register as Farmer</button>
        <button type="button" onClick={() => startWizard('investor')} className="text-xs px-3 py-1.5 rounded-full bg-white border border-gray-200 text-[#1B3C2B] font-bold hover:bg-[#EFEADF]">Register as Investor</button>
        <button type="button" onClick={() => startWizard('update-farm')} className="text-xs px-3 py-1.5 rounded-full bg-white border border-gray-200 text-[#1B3C2B] font-bold hover:bg-[#EFEADF]">Update Farm Profile</button>
        {wizardKind && <button type="button" onClick={cancelWizard} className="text-xs px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100">Cancel onboarding</button>}
      </div>

      {wizardConfirming && (
        <div className="flex gap-2 mb-3">
          <button type="button" onClick={() => void (async () => { await submitWizardAnswer('confirm'); })()} disabled={wizardBusy} className="px-4 py-2 rounded-xl bg-[#1B3C2B] text-white text-xs font-bold disabled:opacity-60">
            {wizardBusy ? 'Saving…' : 'Confirm and save'}
          </button>
          <button type="button" onClick={cancelWizard} disabled={wizardBusy} className="px-4 py-2 rounded-xl border border-gray-200 text-stone-700 text-xs font-bold disabled:opacity-60">
            Cancel
          </button>
        </div>
      )}

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto bg-[#F7F2E7] rounded-2xl border border-stone-200 p-3 sm:p-5 space-y-4 shadow-inner">
        {displayMessages.map((msg) => {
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
                    ? 'bg-[#1B3C2B] text-white'
                    : 'bg-[#26332A] text-white'
                }`}
              >
                {isUser ? <User size={15} /> : <Bot size={16} className="text-[#6F8B5E]" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`relative max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 text-xs sm:text-sm shadow-sm ${
                  isUser
                    ? 'bg-[#1B3C2B] text-white rounded-tr-xs'
                    : 'bg-white text-[#26332A] border border-gray-200 rounded-tl-xs'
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
                        <h4 key={idx} className="font-black text-[#1B3C2B] text-sm sm:text-base mt-2 mb-1">
                          {line.replace('### ', '')}
                        </h4>
                      );
                    }
                    if (line.startsWith('- **') || line.startsWith('1. **')) {
                      return (
                        <p key={idx} className="pl-2">
                          <strong className={isUser ? 'text-white' : 'text-[#1B3C2B]'}>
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
                    isUser ? 'border-white/20 text-[#E5E0CE]' : 'border-gray-100 text-stone-400'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      onClick={() => copyToClipboard(msg.text, msg.id)}
                      className="hover:text-stone-700 flex items-center gap-1 transition-colors font-semibold"
                      title="Copy advice"
                    >
                      {copiedId === msg.id ? <Check size={12} className="text-[#1B3C2B]" /> : <Copy size={12} />}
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
            <div className="w-8 h-8 rounded-2xl bg-[#1B3C2B] text-white flex items-center justify-center shadow-xs">
              <Bot size={16} className="text-[#6F8B5E]" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-xs p-4 shadow-sm flex items-center gap-2 text-xs text-stone-600 font-medium">
              <Loader2 size={16} className="animate-spin text-[#1B3C2B]" />
              <span>Analyzing agronomy data & formulating recommendation...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions Carousel / Chips */}
      <div className="py-2.5 overflow-x-auto no-scrollbar flex items-center gap-2 shrink-0">
        <span className="text-[11px] font-black text-stone-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle size={13} className="text-[#C49A6C]" />
          <span>Quick Ask:</span>
        </span>
        {SUGGESTED_FARM_AI_QUESTIONS.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handlePromptClick(q)}
            className="shrink-0 text-xs px-3.5 py-1.5 rounded-full bg-white hover:bg-[#EFEADF] border border-gray-200 text-[#26332A] hover:text-[#1B3C2B] transition-colors shadow-2xs font-bold"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form & Image Preview */}
      <div className="bg-white rounded-2xl border border-stone-200 p-2 sm:p-3 shadow-sm space-y-2">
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
            className="p-2.5 rounded-xl border border-gray-200 text-stone-500 hover:text-[#1B3C2B] hover:bg-[#EFEADF] transition-colors"
            title="Attach Crop Photo for Disease Diagnosis"
          >
            <ImageIcon size={18} />
          </button>

          <input
            id="farm-ai-query-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask Mundi about maize diseases, fertilizer schedules, broiler feeding..."
            className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm text-[#26332A] bg-[#F7F2E7] rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B] focus:bg-white font-medium"
          />

          <button
            type="submit"
            id="send-farm-ai-btn"
            disabled={(!inputText.trim() && !selectedImage) || isAiLoading}
            className="p-2.5 sm:px-5 sm:py-2.5 rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] text-white font-black text-xs sm:text-sm shadow-md shadow-[#1B3C2B]/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
          >
            <Send size={16} />
            <span className="hidden sm:inline">Ask Mundi</span>
          </button>
        </form>

        {/* Disclaimer Footer */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-400 text-center font-medium">
          <AlertCircle size={12} className="text-[#B65C45] shrink-0" />
          <span>Mundi guidance does not replace physical inspection by certified Agritex field officers.</span>
        </div>
      </div>
    </div>
  );
};
