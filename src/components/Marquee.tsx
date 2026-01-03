'use client'

import { motion } from 'framer-motion'

interface MarqueeProps {
    items: string[]
}

export const Marquee = ({ items }: MarqueeProps) => {
    return (
        <div className="relative flex overflow-hidden bg-white py-10 border-y border-slate-100">

            {/* Gradients for smooth fade in/out */}
            <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-white to-transparent z-20" />
            <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-white to-transparent z-20" />

            <motion.div
                className="flex gap-24 items-center whitespace-nowrap"
                animate={{
                    x: [0, -1000],
                }}
                transition={{
                    x: {
                        repeat: Infinity,
                        repeatType: "loop",
                        duration: 30,
                        ease: "linear",
                    },
                }}
            >
                {/* Triple the items to ensure smooth infinite loop without gaps */}
                {[...items, ...items, ...items, ...items].map((item, index) => (
                    <span
                        key={index}
                        className="text-5xl lg:text-7xl font-bold text-transparent stroke-text hover:text-blue-600 transition-all duration-300 cursor-default uppercase tracking-tight"
                        style={{ WebkitTextStroke: '1px #2563EB' }}
                    >
                        {item}
                    </span>
                ))}
            </motion.div>
        </div>
    )
}
