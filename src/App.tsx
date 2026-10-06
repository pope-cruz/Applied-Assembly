import { MotionConfig } from 'motion/react'
import { Assistant } from './components/Assistant'
import { Closing } from './components/Closing'
import { EventTypes, Features } from './components/Features'
import { Hero } from './components/Hero'
import { History } from './components/History'
import { Nav } from './components/landing/Nav'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="px-3 pt-3 md:px-4">
        <Nav />
        <main className="mx-auto flex w-full max-w-[1440px] flex-col overflow-clip">
          <Hero />
          <EventTypes />
          <Features />
          <History />
          <Assistant />
          <Closing />
        </main>
      </div>
    </MotionConfig>
  )
}
