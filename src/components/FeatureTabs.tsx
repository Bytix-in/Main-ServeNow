'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, QrCode, Clock, TrendingUp, ChevronDown } from 'lucide-react'
import Image from 'next/image'

const features = [
    {
        id: 0,
        title: "Connect",
        subtitle: "The Foundation",
        desc: "Sync your complete menu and inventory in seconds. Everything starts here.",
        fullDesc: "Integrate directly with your existing POS or work standalone. Real-time sync means you never oversell an item again.",
        icon: <Zap className="w-5 h-5" />,
        color: "bg-slate-900",
        img: "/owner-waiter-chef.png"
    },
    {
        id: 1,
        title: "Order",
        subtitle: "The Spark",
        desc: "Customers scan a QR code and order instantly.",
        fullDesc: "No app downloads. Customers browse a beautiful digital menu, customize orders, and pay directly from their phone.",
        icon: <QrCode className="w-5 h-5" />,
        color: "bg-blue-600",
        img: "/customer-menu.jpeg"
    },
    {
        id: 2,
        title: "Prepare",
        subtitle: "The Engine",
        desc: "Orders fire straight to the kitchen display.",
        fullDesc: "Chefs see exactly what to cook and when. No lost tickets, no confusion, just a perfectly orchestrated kitchen.",
        icon: <Clock className="w-5 h-5" />,
        color: "bg-orange-500",
        img: "/Tab (1).png"
    },
    {
        id: 3,
        title: "Grow",
        subtitle: "The Result",
        desc: "Watch revenue grow with automated analytics.",
        fullDesc: "Get detailed insights on top-selling items, peak hours, and customer retention. Automated reports delivered daily.",
        icon: <TrendingUp className="w-5 h-5" />,
        color: "bg-green-600",
        img: "/laptop (1).png"
    }
]

export default function FeatureTabs() {
    const [activeTab, setActiveTab] = useState(0)
    const [isPaused, setIsPaused] = useState(false)
    const [progress, setProgress] = useState(0)

    // Auto-cycle logic
    useEffect(() => {
        if (isPaused) return

        const duration = 5000 // 5 seconds per slide
        const interval = 100 // Update progress every 100ms

        const timer = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    setActiveTab(current => (current + 1) % features.length)
                    return 0
                }
                return prev + (interval / duration * 100)
            })
        }, interval)

        return () => clearInterval(timer)
    }, [isPaused, activeTab])

    // Reset progress when tab changes manually
    const handleTabClick = (index: number) => {
        setActiveTab(index)
        setProgress(0)
    }

    return (
        <section className="py-24 bg-white">
            <div className="container mx-auto px-6">

                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
                        How <span className="text-blue-600">ServeNow</span> works.
                    </h2>
                    <p className="text-lg text-slate-500">
                        A unified workflow from the first scan to the final report.
                    </p>
                </div>

                {/* DESKTOP VIEW */}
                <div className="hidden lg:grid grid-cols-12 gap-12 items-center"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    {/* Left Column: Tabs */}
                    <div className="col-span-4 flex flex-col gap-4">
                        {features.map((feature, index) => {
                            const isActive = activeTab === index

                            return (
                                <div
                                    key={feature.id}
                                    onClick={() => handleTabClick(index)}
                                    className={`relative p-6 rounded-2xl cursor-pointer transition-all duration-300 border border-transparent ${isActive ? 'bg-slate-50 border-slate-200' : 'hover:bg-white hover:border-slate-100'}`}
                                >
                                    {/* Progress Bar (Only for active) */}
                                    {isActive && (
                                        <div className="absolute bottom-0 left-0 h-1 bg-slate-200 w-full rounded-b-2xl overflow-hidden">
                                            <motion.div
                                                className="h-full bg-blue-600"
                                                initial={{ width: `${progress}%` }}
                                                animate={{ width: `${progress}%` }}
                                                transition={{ ease: "linear", duration: 0.1 }}
                                            />
                                        </div>
                                    )}

                                    <div className="flex items-start gap-4">
                                        <div className={`mt-1 w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                            {feature.icon}
                                        </div>
                                        <div>
                                            <h3 className={`text-xl font-bold mb-1 transition-colors ${isActive ? 'text-slate-900' : 'text-slate-500'}`}>
                                                {feature.title}
                                            </h3>
                                            <p className={`text-sm leading-relaxed transition-colors ${isActive ? 'text-slate-600' : 'text-slate-400'}`}>
                                                {feature.desc}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Right Column: Dynamic Content */}
                    <div className="col-span-8 h-[600px] relative rounded-[2.5rem] bg-slate-100 border border-slate-200 overflow-hidden shadow-2xl">
                        <AnimatePresence mode='wait'>
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.4 }}
                                className="absolute inset-0 flex flex-col"
                            >
                                {/* Image Area */}
                                <div className="flex-1 relative bg-slate-50 m-4 rounded-[2rem] overflow-hidden border border-slate-200/50">
                                    <Image
                                        src={features[activeTab].img}
                                        alt={features[activeTab].title}
                                        fill
                                        className="object-cover object-center"
                                        priority
                                    />
                                </div>

                                {/* Text Details overlay/bottom */}
                                <div className="px-10 pb-8 pt-2">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white ${features[activeTab].color}`}>
                                            {features[activeTab].subtitle}
                                        </span>
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900 mb-2">{features[activeTab].title}</h3>
                                    <p className="text-slate-600 leading-relaxed max-w-2xl">{features[activeTab].fullDesc}</p>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>


                {/* MOBILE VIEW (Accordion) */}
                <div className="lg:hidden flex flex-col gap-4">
                    {features.map((feature, index) => {
                        const isActive = activeTab === index

                        return (
                            <div
                                key={feature.id}
                                className={`rounded-2xl border transition-all duration-300 overflow-hidden ${isActive ? 'bg-slate-50 border-slate-200 shadow-lg' : 'bg-white border-slate-100'}`}
                            >
                                <div
                                    onClick={() => handleTabClick(isActive ? -1 : index)}
                                    className="p-6 flex items-center justify-between cursor-pointer"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                            {feature.icon}
                                        </div>
                                        <div className="text-left">
                                            <h3 className={`text-lg font-bold ${isActive ? 'text-slate-900' : 'text-slate-600'}`}>
                                                {feature.title}
                                            </h3>
                                            {!isActive && <p className="text-xs text-slate-400">{feature.subtitle}</p>}
                                        </div>
                                    </div>
                                    <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${isActive ? 'rotate-180' : ''}`} />
                                </div>

                                <AnimatePresence>
                                    {isActive && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <div className="px-6 pb-6 pt-0">
                                                <p className="text-slate-600 mb-6 text-sm leading-relaxed border-t border-slate-200 pt-4">
                                                    {feature.fullDesc}
                                                </p>
                                                <div className="relative aspect-video rounded-xl overflow-hidden shadow-sm border border-slate-200">
                                                    <Image
                                                        src={feature.img}
                                                        alt={feature.title}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )
                    })}
                </div>

            </div>
        </section>
    )
}
