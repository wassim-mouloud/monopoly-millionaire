import { motion } from 'framer-motion'
import { WINNING_CASH } from './engine/constants.ts'

export default function App() {
  return (
    <main className="grid min-h-screen place-items-center bg-emerald-950 p-6 text-center text-emerald-50">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold text-amber-300">Monopoly Millionaire</h1>
        <p className="mt-3">First to M{WINNING_CASH.toLocaleString('en-US')} in cash wins.</p>
      </motion.div>
    </main>
  )
}
