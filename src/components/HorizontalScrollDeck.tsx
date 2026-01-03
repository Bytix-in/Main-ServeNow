'use client'

import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { Zap, QrCode, Clock, TrendingUp } from 'lucide-react'
import Image from 'next/image'

const cards = [
    {
        id: 1,
        title: "The Foundation",
        subtitle: "Connect & Sync",
        desc: "Sync your complete menu and inventory in seconds. Everything starts here.",
        icon: <Zap className="w-8 h-8 text-white" />,
        color: "bg-slate-900",
        img: "/owner-waiter-chef.png" // Placeholder, ideally a dashboard screenshot
    },
    {
        id: 2,
        title: "The Spark",
        subtitle: "Qr Order",
        desc: "Customers scan a QR code and order instantly. No app downloads, no friction.",
        icon: <QrCode className="w-8 h-8 text-white" />,
        color: "bg-blue-600",
        img: "/customer-menu.jpeg"
    },
    {
        id: 3,
        title: "The Engine",
        subtitle: "Kitchen KDS",
        desc: "Orders fire straight to the kitchen. Chefs see what to cook, when to cook it.",
        icon: <Clock className="w-8 h-8 text-white" />,
        color: "bg-orange-500",
        img: "/Tab (1).png"
    },
    {
        id: 4,
        title: "The Result",
        subtitle: "Growth & Analytics",
        desc: "Watch your revenue grow with automated marketing and detailed reports.",
        icon: <TrendingUp className="w-8 h-8 text-white" />,
        color: "bg-green-600",
        img: "/laptop (1).png"
    }
]

export default function HorizontalScrollDeck() {
    const targetRef = useRef(null)

    // Track scroll progress of the component
    const { scrollYProgress } = useScroll({
        target: targetRef,
    })

    // Map vertical scroll to horizontal movement
    // We want to move from 0% to -(total width - screen width)
    // For 4 cards, say each is 80vw + gap, we roughly want to slide mostly to the left
    const x = useTransform(scrollYProgress, [0, 1], ["1%", "-75%"])

    return (
        <>
            <section ref={targetRef} className="relative h-[300vh] hidden lg:block bg-white">
                <div className="sticky top-0 flex h-screen items-center overflow-hidden">

                    <motion.div style={{ x }} className="flex gap-20 pl-20 pr-20">
                        {/* Intro Text Card */}
                        <div className="min-w-[30vw] flex flex-col justify-center">
                            <h2 className="text-6xl font-bold text-slate-900 mb-6 leading-tight">
                                How <span className="text-blue-600">ServeNow</span><br />transforms your flow.
                            </h2>
                            <p className="text-xl text-slate-500 max-w-md">
                                Scroll to see how we've simplified the complex mesh of restaurant operations into a linear, automated workflow.
                            </p>
                        </div>

                        {/* Dynamic Cards */}
                        {cards.map((card) => (
                            <div
                                key={card.id}
                                className={`group relative min-w-[60vw] h-[70vh] rounded-[3rem] overflow-hidden shadow-2xl transition-transform duration-300 hover:scale-[1.02] ${card.color}`}
                            >
                                {/* Content Overlay */}
                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors z-10" />

                                <div className="absolute top-12 left-12 z-20">
                                    <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-6 border border-white/10">
                                        {card.icon}
                                    </div>
                                    <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold uppercase tracking-wider mb-2">
                                        {card.subtitle}
                                    </span>
                                    <h3 className="text-5xl font-bold text-white mb-4">{card.title}</h3>
                                    <p className="text-lg text-white/80 max-w-md leading-relaxed">{card.desc}</p>
                                </div>

                                {/* Image Background / Content */}
                                <div className="absolute bottom-0 right-0 w-2/3 h-2/3 flex items-end justify-end p-8 z-0">
                                    <Image
                                        src={card.img}
                                        alt={card.title}
                                        width={800}
                                        height={600}
                                        className="w-full h-full object-contain object-right-bottom drop-shadow-2xl translate-y-10 group-hover:translate-y-0 transition-transform duration-500"
                                        priority={card.id < 3}
                                    />
                                </div>
                            </div>
                        ))}
                    </motion.div>

                </div>
            </section>

            {/* MOBILE / TABLET VIEW (Vertical Stack) */}
            <section className="py-24 bg-white lg:hidden">
                <div className="container mx-auto px-6">
                    <div className="mb-16">
                        <h2 className="text-4xl font-bold text-slate-900 mb-4">How <span className="text-blue-600">ServeNow</span><br />works.</h2>
                        <p className="text-lg text-slate-600">A simple, automated workflow.</p>
                    </div>

                    <div className="flex flex-col gap-8">
                        {cards.map((card) => (
                            <div key={card.id} className={`rounded-[2rem] p-8 ${card.color} text-white relative overflow-hidden shadow-lg min-h-[400px] flex flex-col justify-between`}>
                                <div className="relative z-10">
                                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-4 border border-white/10">
                                        {card.icon}
                                    </div>
                                    <h3 className="text-2xl font-bold mb-2">{card.title}</h3>
                                    <p className="text-white/80 text-sm">{card.desc}</p>
                                </div>
                                <div className="relative z-0 mt-8 flex justify-end transform translate-x-4">
                                    <Image
                                        src={card.img}
                                        alt={card.title}
                                        width={300}
                                        height={200}
                                        className="w-48 h-auto object-contain drop-shadow-xl"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </>
    )
}
