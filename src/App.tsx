import Hero from './components/Hero'
import TripleAxis from './components/TripleAxis'
import CapWall from './components/CapWall'
import ResilienceJourney from './components/ResilienceJourney'
import Footer from './components/Footer'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import type { Session } from '@supabase/supabase-js'
import { LogIn, LogOut } from 'lucide-react'

function App() {
  const [session, setSession] = useState<Session | null>(null)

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

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    })
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }
  return (
    <div className="min-h-screen bg-white text-black selection:bg-[#e12320] selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 w-full z-50 bg-white/90 backdrop-blur-xl border-b-[3px] border-black">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 flex items-center justify-center rotate-3 border-[3px] border-black shadow-[3px_3px_0px_0px_#e12320]">
                <img src="/src/assets/logo.png" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <span className="text-2xl font-black uppercase tracking-tighter">Click <span className="text-[#e12320]">or</span> Cap</span>
          </div>
          
          <div className="hidden md:flex items-center gap-6">
            <a href="#" className="text-sm font-black uppercase tracking-widest hover:text-[#e12320] transition-all border-b-2 border-transparent hover:border-black">Audit</a>
            <a href="#" className="text-sm font-black uppercase tracking-widest hover:text-[#e12320] transition-all border-b-2 border-transparent hover:border-black">Wall of Cap</a>
            <a href="#" className="text-sm font-black uppercase tracking-widest hover:text-[#e12320] transition-all border-b-2 border-transparent hover:border-black">Resilience</a>
            <a href="/extension.zip" download className="neo-btn py-2 px-6 shadow-[3px_3px_0px_0px_#000]">
              Download Extension
            </a>
            {session ? (
              <button 
                onClick={handleLogout}
                className="neo-btn py-2 px-6 shadow-[3px_3px_0px_0px_#e12320] flex items-center gap-2"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            ) : (
              <button 
                onClick={handleLogin}
                className="neo-btn py-2 px-6 shadow-[3px_3px_0px_0px_#e12320] flex items-center gap-2"
              >
                <LogIn size={16} />
                <span>Sign Up</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      <main>
        <Hero />
        <TripleAxis />
        <CapWall />
        <ResilienceJourney />
      </main>

      <Footer />
    </div>
  )
}

export default App
