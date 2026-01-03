'use client'

import { motion } from 'framer-motion'
import { useState } from 'react'
import Image from 'next/image'

const steps = [
    {
        id: "01",
        title: "Connect",
        desc: "Sync menu & inventory instantly.",
        color: "bg-blue-600",
        img: "/Gemini_Generated_Image_k80t6uk80t6uk80t.png",
        path: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"
    },
    {
        id: "02",
        title: "Order",
        desc: "Scan QR. No app needed.",
        color: "bg-indigo-600",
        img: "/Gemini_Generated_Image_ecvwizecvwizecvw.png",
        path: "M4 4h4v4H4zm12 0h4v4h-4zM4 16h4v4H4zm12 0h4v4h-4zM2 2h8v8H2zm12 0h8v8h-8zM2 16h8v8H2zm12 0h8v8h-8z"
    },
    {
        id: "03",
        title: "Prepare",
        desc: "Auto-fire to Kitchen KDS.",
        color: "bg-violet-600",
        img: "/Gemini_Generated_Image_v5ety5v5ety5v5et.png",
        path: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"
    },
    {
        id: "04",
        title: "Grow",
        desc: "Real-time analytics & reports.",
        color: "bg-fuchsia-600",
        img: "/owner-waiter-chef.png",
        path: "M23 8c0 1.1-.9 2-2 2-.18 0-.35-.02-.51-.07l-3.56 3.55c.05.16.07.34.07.52 0 1.1-.9 2-2 2s-2-.9-2-2c0-.18.02-.36.07-.52l-2.55-2.55c-.16.05-.34.07-.52.07s-.36-.02-.52-.07l-4.55 4.56c.05.16.07.33.07.51 0 1.1-.9 2-2 2s-2-.9-2-2c0-.18.02-.36.07-.52l2.55-2.55c.16-.05.34-.07.52-.07s.36.02.52.07l4.56-4.55C12.98 5.36 12.96 5.18 12.96 5c0-1.1.9-2 2-2s2 .9 2 2c0 .18-.02.36-.07.52l3.55 3.55c.16-.05.34-.07.52-.07 1.1 0 2 .9 2 2z"
    }
]

export default function KineticProcess() {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

    return (
        <section className="py-24 bg-white">
            <div className="container mx-auto px-6">

                <div className="text-center max-w-3xl mx-auto mb-20">
                    <h2 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6 tracking-tight">
                        Power in <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">motion.</span>
                    </h2>
                    <p className="text-lg text-slate-500">
                        A purely digital workflow designed for speed.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {steps.map((step, index) => {
                        const isHovered = hoveredIndex === index

                        return (
                            <motion.div
                                key={step.id}
                                onMouseEnter={() => setHoveredIndex(index)}
                                onMouseLeave={() => setHoveredIndex(null)}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                viewport={{ once: true }}
                                className={`relative h-[450px] rounded-[2.5rem] overflow-hidden border border-slate-200 transition-all duration-500 group cursor-default bg-slate-50`}
                            >
                                {/* Background Image & Overlay */}
                                <div className="absolute inset-0 z-0">
                                    <Image
                                        src={step.img}
                                        alt={step.title}
                                        fill
                                        className={`object-cover transition-transform duration-700 ${isHovered ? 'scale-110' : 'scale-100'}`}
                                    />
                                    {/* Overlay: Dark gradient on hover to read text, Light initially to hide image */}
                                    <div className={`absolute inset-0 transition-all duration-500 ${isHovered ? 'bg-gradient-to-t from-black/80 via-transparent to-transparent' : 'bg-slate-50 opacity-100'}`} />
                                </div>

                                {/* Massive Number Background */}
                                <div className={`absolute -top-10 -right-8 text-[10rem] font-bold leading-none select-none transition-opacity duration-500 z-10 ${isHovered ? 'opacity-0' : 'opacity-100 text-slate-900/5'}`}>
                                    {step.id}
                                </div>

                                {/* Content Container */}
                                <div className="absolute inset-0 z-20 p-8 flex flex-col justify-end">

                                    {/* Icon - Fade out on hover to show image better? Or keep it? User said "Only images appear". Let's fade out the icon wrapper background but keep the icon simple or fade it out? 
                                        "Only the images appear and the bottom line animation". 
                                        Lets fade out the icon container opacity on hover so the image is the hero.
                                    */}
                                    <div className={`flex-1 flex items-center justify-center transition-opacity duration-500 ${isHovered ? 'opacity-0' : 'opacity-100'}`}>
                                        <div className="w-24 h-24 rounded-2xl flex items-center justify-center bg-white shadow-sm border border-slate-100">
                                            <svg viewBox="0 0 24 24" className="w-12 h-12 text-slate-900" fill="currentColor">
                                                <path d={step.path} />
                                            </svg>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className={`text-3xl font-bold mb-3 transition-colors duration-300 ${isHovered ? 'text-white' : 'text-slate-900'}`}>
                                            {step.title}
                                        </h3>
                                        <p className={`font-medium leading-relaxed transition-colors duration-300 ${isHovered ? 'text-white/90' : 'text-slate-500'}`}>
                                            {step.desc}
                                        </p>
                                    </div>

                                    <div className={`h-1 w-12 mt-6 rounded-full transition-all duration-500 ${isHovered ? 'bg-white w-full' : 'bg-slate-200'}`} />
                                </div>

                            </motion.div>
                        )
                    })}
                </div>

            </div>
        </section>
    )
}
