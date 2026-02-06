import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import type { Session } from '@supabase/supabase-js'
import { User, Shield, EyeOff, FileText, LogOut, Settings, ArrowLeft, Wand2, Ghost, Eraser } from 'lucide-react'

type HiderMode = 'sensor' | 'substitute' | 'hide';

// 0. Reusable SubPage component (moved outside for stability)
const SubPage = ({ title, onBack, description }: { title: string, onBack: () => void, description?: string }) => {
  console.log(`Rendering SubPage: ${title}`);
  return (
    <div className="w-full h-full flex flex-col pt-2 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center gap-3 mb-6 border-b-[3px] border-black pb-4">
        <button 
          onClick={(e) => { 
            e.preventDefault(); 
            console.log('Back button clicked');
            onBack(); 
          }}
          type="button"
          className="hover:bg-gray-200 p-2 rounded-full transition-colors border-2 border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer active:translate-y-0.5 active:shadow-none bg-white"
        >
          <ArrowLeft size={20} className="text-black" />
        </button>
        <h2 className="text-xl font-black uppercase tracking-tight">{title}</h2>
      </div>
      
      <div className="flex-1 bg-white border-[3px] border-black p-6 shadow-[4px_4px_0px_0px_#e12320] flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-[#FAF9F6] border-2 border-black rounded flex items-center justify-center mb-4">
            <Settings size={32} className="text-gray-400" />
          </div>
          <p className="text-black font-black uppercase text-lg mb-2">Configure</p>
          <p className="text-gray-500 font-bold text-sm">
            {description || "Settings for this feature will appear here in the next update."}
          </p>
      </div>
    </div>
  );
};

// Text Changer Settings Component
const TextChangerSettings = ({ onBack }: { onBack: () => void }) => {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load existing API key
    // @ts-ignore
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      // @ts-ignore
      chrome.storage.local.get(['openrouter_api_key'], (result: { openrouter_api_key?: string }) => {
        if (result.openrouter_api_key) {
          setApiKey(result.openrouter_api_key);
        }
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  const saveApiKey = () => {
    // @ts-ignore
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      // @ts-ignore
      chrome.storage.local.set({ openrouter_api_key: apiKey }, () => {
        console.log('API key saved');
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      });
    }
  };

  return (
    <div className="w-full h-full flex flex-col pt-2 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center gap-3 mb-4 border-b-[3px] border-black pb-4">
        <button 
          onClick={() => onBack()}
          className="hover:bg-gray-200 p-2 rounded-full transition-colors border-2 border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer active:translate-y-0.5 active:shadow-none"
        >
          <ArrowLeft size={20} className="text-black" />
        </button>
        <h2 className="text-xl font-black uppercase tracking-tight">Hate Speech Filter</h2>
      </div>

      {/* Description */}
      <div className="mb-4 text-center px-2">
        <p className="text-sm font-bold text-gray-600 leading-tight">
          Automatically detect and remove hate speech, slurs, and harmful content from your text as you type.
        </p>
      </div>

      {/* API Key Input */}
      <div className="flex-1 space-y-4 px-1">
        <div className="bg-white border-[3px] border-black p-4">
          <label className="block font-black uppercase text-xs mb-2 text-gray-700">
            OpenRouter API Key
          </label>
          <p className="text-[10px] font-bold text-gray-500 mb-3">
            Get a free API key at{' '}
            <a 
              href="https://openrouter.ai/keys" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-[#e12320] underline"
            >
              openrouter.ai/keys
            </a>
          </p>
          
          {loading ? (
            <div className="h-10 bg-gray-100 animate-pulse border-2 border-black"></div>
          ) : (
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-or-..."
              className="w-full border-2 border-black p-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#e12320]"
            />
          )}
          
          <button
            onClick={saveApiKey}
            disabled={!apiKey}
            className={`w-full mt-3 py-2 font-bold uppercase text-sm border-2 border-black transition-all ${
              saved 
                ? 'bg-green-500 text-white' 
                : apiKey 
                  ? 'bg-black text-white shadow-[3px_3px_0px_0px_#e12320] hover:translate-y-0.5 hover:shadow-none' 
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {saved ? '✓ Saved!' : 'Save Key'}
          </button>
        </div>

        {/* How it works */}
        <div className="bg-[#FAF9F6] border-2 border-black p-3">
          <p className="font-black uppercase text-xs mb-2">How it works</p>
          <ul className="text-[10px] font-bold text-gray-600 space-y-1">
            <li>• Type in any input field</li>
            <li>• Wait ~1 second after you stop</li>
            <li>• Hate speech gets auto-removed ✨</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

// Functional Extension Popup Component (only used in actual extension)
const ExtensionPopup = () => {
  const [session, setSession] = useState<Session | null>(null)
  const [view, setView] = useState<'main' | 'audit' | 'hider' | 'text'>('main')
  const [trustScore, setTrustScore] = useState<number | null>(null)
  const [auditEnabled, setAuditEnabled] = useState(true)
  const [hiderEnabled, setHiderEnabled] = useState(false)
  const [textChangerEnabled, setTextChangerEnabled] = useState(false)
  const [hiderMode, setHiderMode] = useState<HiderMode>('sensor')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // 1. Fetch User Data & Settings from DB
  useEffect(() => {
    if (!session?.user?.id) return;

    const fetchData = async () => {
      // Fetch Profile (Trust Score)
      const { data: profile } = await supabase
        .from('profiles')
        .select('trust_score')
        .eq('id', session.user.id)
        .single();
      
      if (profile) setTrustScore(profile.trust_score);

      // Fetch Settings
      const { data: settings } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      if (settings) {
        setAuditEnabled(settings.audit_enabled);
        setHiderEnabled(settings.hider_enabled);
        setTextChangerEnabled(settings.text_changer_enabled);
        if (settings.hider_mode) setHiderMode(settings.hider_mode as HiderMode);
      }
    };

    fetchData();

    // REAL-TIME SUBSCRIPTION for Trust Score
    const profileSubscription = supabase
      .channel(`profile-changes-${session.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${session.user.id}`
        },
        (payload) => {
          console.log('Profile updated in real-time:', payload);
          if (payload.new && typeof payload.new.trust_score !== 'undefined') {
            setTrustScore(payload.new.trust_score);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(profileSubscription);
    };
  }, [session?.user?.id]);

  // 2. Toggle Handler with DB Persistence
  const toggleSetting = async (setting: 'audit_enabled' | 'hider_enabled' | 'text_changer_enabled', value: boolean) => {
    // Optimistic Update
    if (setting === 'audit_enabled') setAuditEnabled(value);
    if (setting === 'hider_enabled') setHiderEnabled(value);
    if (setting === 'text_changer_enabled') setTextChangerEnabled(value);

    // DB Update
    if (session?.user?.id) {
      /* Optimistic local storage update for instant content script reaction */
      // @ts-ignore
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        // @ts-ignore
        chrome.storage.local.set({ [setting]: value }, () => {
             console.log(`Updated local storage: ${setting} = ${value}`);
        });
      }

      await supabase
        .from('user_settings')
        .upsert({ user_id: session.user.id, [setting]: value });
    }
  };

  const saveHiderMode = async (mode: HiderMode) => {
    setHiderMode(mode);
    
    if (session?.user?.id) {
      // @ts-ignore
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        // @ts-ignore
        chrome.storage.local.set({ hider_mode: mode }, () => {
             console.log(`Updated local storage: hider_mode = ${mode}`);
        });
      }

      await supabase
        .from('user_settings')
        .upsert({ user_id: session.user.id, hider_mode: mode });
    }
  };

  // Auto-sync session from active tab
  useEffect(() => {
    if (session) return;
    
    // @ts-ignore
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      // @ts-ignore
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
          // @ts-ignore
          chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_SUPABASE_SESSION' }, (response) => {
            if (response && response.session) {
              console.log('Syncing session from page...');
              supabase.auth.setSession(response.session);
            }
          });
        }
      });
    }
  }, [session])

  const handleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          // @ts-ignore
          redirectTo: chrome?.runtime?.getURL('popup.html') || window.location.origin
        }
      });
      if (error) {
        console.error('Login error:', error);
        alert('Connection failed: ' + error.message);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      alert('An unexpected error occurred.');
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }



  if (!session) {
    return (
      <div className="w-[350px] h-[500px] bg-[#FAF9F6] p-6 font-space flex flex-col items-center justify-center text-center">
        <div className="w-24 h-24 mb-6 border-[3px] border-black rounded-full overflow-hidden shadow-[4px_4px_0px_0px_#e12320] bg-white flex items-center justify-center">
          <img src="/logo.png" alt="Logo" className="w-20 h-20 object-contain" />
        </div>
        
        <h1 className="text-3xl font-black uppercase tracking-tighter mb-2">Welcome!</h1>
        <p className="text-sm font-bold text-gray-500 mb-4 max-w-[250px]">To use this extension, please sign up on our website first.</p>
        
        <div className="bg-white border-[3px] border-black p-4 mb-6">
          <p className="text-xs font-bold text-black mb-2">📍 How to get started:</p>
          <ol className="text-xs text-left space-y-1 text-gray-700">
            <li>1. Visit our landing page</li>
            <li>2. Click "Google Login"</li>
            <li>3. Come back here - you'll be logged in!</li>
          </ol>
        </div>
        
        <button 
          onClick={handleLogin}
          className="w-full bg-black text-white border-[3px] border-black py-3 font-bold uppercase tracking-widest shadow-[4px_4px_0px_0px_#e12320] hover:translate-y-1 hover:shadow-none transition-all flex items-center justify-center gap-3"
        >
          <span>Connect Account</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-[350px] h-[600px] bg-[#FAF9F6] p-5 font-space flex flex-col items-center">
      {view === 'main' ? (
        <>
          {/* User Profile */}
          <div className="flex flex-col items-center mb-8 w-full relative group">
            <button 
              onClick={handleLogout}
              className="absolute top-0 right-0 p-1.5 bg-white border-2 border-black rounded-full text-black opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-100"
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>

            <div className="w-20 h-20 rounded-full border-[3px] border-black bg-white flex items-center justify-center shadow-[4px_4px_0px_0px_#e12320] mb-3 overflow-hidden">
              {session.user.user_metadata.avatar_url ? (
                <img src={session.user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User size={40} className="text-black" strokeWidth={2.5} />
              )}
            </div>
            <h2 className="text-lg font-black uppercase tracking-tight text-black leading-none max-w-full truncate px-4">
              {session.user.user_metadata.full_name || 'User'}
            </h2>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1 max-w-full truncate px-4">
              {session.user.email}
            </p>
          </div>

          <div className="w-full bg-white border-[3px] border-black p-4 mb-8 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-center relative overflow-hidden flex-1 flex flex-col justify-center">
            <div className="absolute top-0 left-0 w-full h-2 bg-[#e12320]" />
            
            {trustScore === null ? (
               <div className="flex flex-col items-center justify-center h-[72px] animate-pulse">
                  <div className="h-12 w-24 bg-gray-200 rounded mb-2"></div>
               </div>
            ) : (
               <span className="block text-7xl font-black text-black leading-none mb-2 animate-in zoom-in duration-300">
                 {trustScore}
               </span>
            )}
            
            <span className="text-sm font-black uppercase tracking-[0.3em] text-[#e12320]">Trust Score</span>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-3 gap-3 w-full pb-2">
            <div className={`p-2 border-[2px] border-black flex flex-col items-center justify-between h-36 transition-all ${auditEnabled ? 'bg-white shadow-[4px_4px_0px_0px_#e12320]' : 'bg-gray-100 opacity-80'}`}>
              <div 
                onClick={() => setView('audit')}
                className="w-10 h-10 rounded border-2 border-black flex items-center justify-center bg-[#FAF9F6] cursor-pointer hover:bg-gray-200 transition-colors"
              >
                <Shield size={20} className={auditEnabled ? "text-black" : "text-gray-400"} />
              </div>
              <span className="font-bold text-xs uppercase tracking-tight mt-2 mb-auto">Audit</span>
              
              <div className="flex items-center gap-2">
                 <div 
                   onClick={(e) => { e.stopPropagation(); toggleSetting('audit_enabled', !auditEnabled); }}
                   className={`w-10 h-5 border-2 border-black rounded-full relative cursor-pointer transition-colors ${auditEnabled ? 'bg-[#e12320]' : 'bg-gray-300'}`}
                 >
                   <div className={`absolute top-0.5 w-3 h-3 bg-white border-2 border-black rounded-full transition-all ${auditEnabled ? 'left-[18px]' : 'left-0.5'}`} />
                 </div>
                 <button 
                    onClick={() => setView('audit')}
                    className="hover:rotate-45 transition-transform text-gray-400 hover:text-black"
                 >
                    <Settings size={14} />
                 </button>
              </div>
            </div>

            <div 
              onClick={() => setView('hider')}
              className={`p-2 border-[2px] border-black flex flex-col items-center justify-between h-36 transition-all cursor-pointer ${hiderEnabled ? 'bg-white shadow-[4px_4px_0px_0px_#e12320]' : 'bg-gray-100 opacity-80'}`}
            >
              <div 
                onClick={() => setView('hider')}
                className="w-10 h-10 rounded border-2 border-black flex items-center justify-center bg-[#FAF9F6] cursor-pointer hover:bg-gray-200 transition-colors"
              >
                <EyeOff size={20} className={hiderEnabled ? "text-black" : "text-gray-400"} />
              </div>
              <span className="font-bold text-xs uppercase tracking-tight mt-2">Hider</span>
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-auto">{hiderMode}</span>
              
              <div className="flex items-center gap-2">
                 <div 
                   onClick={(e) => { e.stopPropagation(); toggleSetting('hider_enabled', !hiderEnabled); }}
                   className={`w-10 h-5 border-2 border-black rounded-full relative cursor-pointer transition-colors ${hiderEnabled ? 'bg-[#e12320]' : 'bg-gray-300'}`}
                 >
                   <div className={`absolute top-0.5 w-3 h-3 bg-white border-2 border-black rounded-full transition-all ${hiderEnabled ? 'left-[18px]' : 'left-0.5'}`} />
                 </div>
                 <button 
                  onClick={() => setView('hider')}
                  className="hover:rotate-45 transition-transform text-gray-400 hover:text-black"
                 >
                  <Settings size={14} />
                 </button>
              </div>
            </div>

            <div className={`p-2 border-[2px] border-black flex flex-col items-center justify-between h-36 transition-all ${textChangerEnabled ? 'bg-white shadow-[4px_4px_0px_0px_#e12320]' : 'bg-gray-100 opacity-80'}`}>
              <div 
                onClick={() => setView('text')}
                className="w-10 h-10 rounded border-2 border-black flex items-center justify-center bg-[#FAF9F6] cursor-pointer hover:bg-gray-200 transition-colors"
              >
                <FileText size={20} className={textChangerEnabled ? "text-black" : "text-gray-400"} />
              </div>
              <span className="font-bold text-[10px] uppercase tracking-tight mt-2 mb-auto text-center leading-tight">Text Change</span>
              
              <div className="flex items-center gap-2">
                 <div 
                   onClick={(e) => { e.stopPropagation(); toggleSetting('text_changer_enabled', !textChangerEnabled); }}
                   className={`w-10 h-5 border-2 border-black rounded-full relative cursor-pointer transition-colors ${textChangerEnabled ? 'bg-[#e12320]' : 'bg-gray-300'}`}
                 >
                   <div className={`absolute top-0.5 w-3 h-3 bg-white border-2 border-black rounded-full transition-all ${textChangerEnabled ? 'left-[18px]' : 'left-0.5'}`} />
                 </div>
                 <button 
                  onClick={() => setView('text')}
                  className="hover:rotate-45 transition-transform text-gray-400 hover:text-black"
                 >
                  <Settings size={14} />
                 </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {view === 'audit' && <SubPage title="Audit Shield" onBack={() => setView('main')} />}
          
          {view === 'hider' && (
            <div className="w-full h-full flex flex-col pt-2 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3 mb-4 border-b-[3px] border-black pb-4">
                <button 
                  onClick={() => setView('main')}
                  className="hover:bg-gray-200 p-2 rounded-full transition-colors border-2 border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer active:translate-y-0.5 active:shadow-none bg-white"
                >
                  <ArrowLeft size={20} className="text-black" />
                </button>
                <h2 className="text-xl font-black uppercase tracking-tight">Content Hider</h2>
              </div>

              {/* Description at Top */}
              <div className="mb-6 text-center px-2">
                 <p className="text-sm font-bold text-gray-600 leading-tight">
                   Protect your workspace by automatically hiding sensitive or inflammatory content from your feed.
                 </p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-1 pb-4">
                 {/* Hider Mode Selection */}
                 
                 {/* 1. Sensor Mode */}
                 <div 
                   onClick={() => saveHiderMode('sensor')}
                   className={`p-4 border-[3px] border-black transition-all cursor-pointer flex items-center gap-4 ${hiderMode === 'sensor' ? 'bg-[#FAF9F6] shadow-[4px_4px_0px_0px_#e12320]' : 'bg-white opacity-60 hover:opacity-100'}`}
                 >
                   <div className={`w-10 h-10 border-2 border-black flex items-center justify-center ${hiderMode === 'sensor' ? 'bg-[#e12320] text-white' : 'bg-gray-100 text-black'}`}>
                      <Ghost size={20} className="fill-current" />
                   </div>
                   <div className="text-left">
                     <h3 className="font-black uppercase text-sm">Sensor</h3>
                     <p className="text-xs font-bold text-gray-500">Keeps first letter + *** <br/>(e.g. "b***")</p>
                   </div>
                 </div>

                 {/* 2. Substitute Mode */}
                 <div 
                   onClick={() => saveHiderMode('substitute')}
                   className={`p-4 border-[3px] border-black transition-all cursor-pointer flex items-center gap-4 ${hiderMode === 'substitute' ? 'bg-[#FAF9F6] shadow-[4px_4px_0px_0px_#e12320]' : 'bg-white opacity-60 hover:opacity-100'}`}
                 >
                   <div className={`w-10 h-10 border-2 border-black flex items-center justify-center ${hiderMode === 'substitute' ? 'bg-[#e12320] text-white' : 'bg-gray-100 text-black'}`}>
                      <Wand2 size={20} />
                   </div>
                   <div className="text-left">
                     <h3 className="font-black uppercase text-sm">Substitute</h3>
                     <p className="text-xs font-bold text-gray-500">Replaces bad words with safe synonyms</p>
                   </div>
                 </div>

                 {/* 3. Hide Mode */}
                 <div 
                   onClick={() => saveHiderMode('hide')}
                   className={`p-4 border-[3px] border-black transition-all cursor-pointer flex items-center gap-4 ${hiderMode === 'hide' ? 'bg-[#FAF9F6] shadow-[4px_4px_0px_0px_#e12320]' : 'bg-white opacity-60 hover:opacity-100'}`}
                 >
                   <div className={`w-10 h-10 border-2 border-black flex items-center justify-center ${hiderMode === 'hide' ? 'bg-[#e12320] text-white' : 'bg-gray-100 text-black'}`}>
                      <Eraser size={20} />
                   </div>
                   <div className="text-left">
                     <h3 className="font-black uppercase text-sm">Hide</h3>
                     <p className="text-xs font-bold text-gray-500">Completely removes the word<br/>(e.g. "")</p>
                   </div>
                 </div>
              </div>
            </div>
          )}
          
          {view === 'text' && (
            <TextChangerSettings onBack={() => setView('main')} />
          )}
        </>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ExtensionPopup />
  </StrictMode>,
)
