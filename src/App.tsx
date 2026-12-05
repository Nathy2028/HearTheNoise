import { Toaster } from 'sonner'
import { MotionModeProvider } from './motion/MotionModeContext'
import { Nav } from './components/Nav/Nav'
import { Hero } from './components/Hero/Hero'
import { Collage } from './components/Collage/Collage'
import { Specs } from './components/Specs/Specs'
import { Listen } from './components/Listen/Listen'
import { Finale } from './components/Finale/Finale'
import { ModeSwitch } from './components/ModeSwitch/ModeSwitch'
import { ContentProvider } from './content/ContentContext'
import { DataToggle } from './content/DataToggle'

export default function App() {
  return (
    <MotionModeProvider>
      <ContentProvider>
      <Nav />
      <main>
        <Hero />
        <Collage />
        <Specs />
        <Listen />
        <Finale />
      </main>
      <ModeSwitch />
      <DataToggle />
      {/* Sonner's default toast — only the theme is adapted. */}
      <Toaster
        theme="dark"
        position="bottom-right"
        // mobile-native: on phones the toast spans the bottom edge — keep it above the mode switch and the home indicator.
        mobileOffset={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))' }}
        toastOptions={{
          style: {
            background: 'var(--ink-2)',
            color: 'var(--paper)',
            border: '1px solid var(--teal-900)',
            fontFamily: 'var(--font-body)',
          },
        }}
      />
      </ContentProvider>
    </MotionModeProvider>
  )
}
