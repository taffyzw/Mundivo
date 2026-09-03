import React from 'react';
import {
  Heart,
  Bot,
  ShoppingBag,
  Home,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab } = useApp();

  const bottomItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'discover', label: 'Discover', icon: Heart },
    { id: 'group-projects', label: 'Projects', icon: TrendingUp },
    { id: 'farm-ai', label: 'Farm AI', icon: Bot },
    { id: 'market', label: 'Market', icon: ShoppingBag },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <nav
      id="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-lg px-3 py-2"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'home' && (activeTab === 'landing' || activeTab === 'home'));

          return (
            <button
              key={item.id}
              id={`bottom-nav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${
                isActive ? 'text-[#1B4332] font-black' : 'text-stone-500 hover:text-[#1B4332]'
              }`}
            >
              <div className="relative">
                <Icon
                  size={20}
                  className={
                    isActive
                      ? item.id === 'discover'
                        ? 'text-rose-600 fill-rose-600'
                        : 'text-[#1B4332] stroke-[2.5]'
                      : 'stroke-[1.8]'
                  }
                />
              </div>
              <span className="text-[11px] mt-0.5 tracking-tight font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
