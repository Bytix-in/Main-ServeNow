'use client'

import { motion } from 'framer-motion'
import { Zap, QrCode, Clock, TrendingUp, ArrowRight } from 'lucide-react'
import Image from 'next/image'

const steps = [
    {
        id: 1,
        title: "The Foundation",
        subtitle: "Connect & Sync",
        desc: "Sync your complete menu and inventory in seconds. Everything starts here. We integrate directly with your existing POS or work as a standalone powerhouse.",
        icon: <Zap className="w-6 h-6 text-white" />,
        color: "bg-slate-900",
        img: "/owner-waiter-chef.png"
    },
    {
        id: 2,
        title: "The Spark",
        subtitle: "Qr Order",
        desc: "Customers scan a QR code and order instantly. No app downloads, no friction. They browse a beautiful digital menu and pay right from their phone.",
        icon: <QrCode className="w-6 h-6 text-white" />,
        color: "bg-blue-600",
        img: "/customer-menu.jpeg"
    },
    {
        id: 3,
        title: "The Engine",
        subtitle: "Kitchen KDS",
        desc: "Orders fire straight to the kitchen. Chefs see exactly what to cook, when to cook it, and in what order. No lost tickets, no confusion.",
        icon: <Clock className="w-6 h-6 text-white" />,
        color: "bg-orange-500",
        img: "/Tab (1).png"
    },
    {
        id: 4,
        title: "The Result",
        subtitle: "Growth & Analytics",
        desc: "Watch your revenue grow. Get detailed insights on top-selling items, peak hours, and customer retention. Automated reports delivered daily.",
        icon: <TrendingUp className="w-6 h-6 text-white" />,
        color: "bg-green-600",
        img: "/laptop (1).png"
    }
]

export default function WorkflowSteps() {
    return (
        <section className="py-32 bg-white relative overflow-hidden">
            <div className="container mx-auto px-6">

                {/* Header */}
                <div className="text-center max-w-3xl mx-auto mb-32">
                    <h2 className="text-5xl md:text-7xl font-bold text-slate-900 mb-8 tracking-tight">
                        How <span className="text-blue-600">ServeNow</span><br className="hidden md:block" /> transforms your flow.
                    </h2>
                    <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
                        We've simplified the complex mesh of restaurant operations into a linear, automated workflow that just works.
                    </p>
                </div>

                {/* Steps Container */}
                <div className="relative">
                    {/* Central Connector Line (Desktop Only) */}
                    <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-px bg-slate-100 -translate-x-1/2">
                        <div className="sticky top-1/2 w-4 h-4 bg-blue-600 rounded-full -translate-x-1.5 shadow-[0_0_0_8px_rgba(37,99,235,0.1)]" />
                    </div>

                    <div className="space-y-32 lg:space-y-0 text-left">
                        {steps.map((step, index) => {
                            const isEven = index % 2 === 0;

                            return (
                                <div key={step.id} className={`lg:flex items-center gap-20 ${isEven ? '' : 'lg:flex-row-reverse'}`}>

                                    {/* Text Side */}
                                    <div className="flex-1 lg:py-20 group">
                                        <motion.div
                                            initial={{ opacity: 0, y: 30 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true, margin: "-100px" }}
                                            transition={{ duration: 0.7 }}
                                            className={`max-w-xl mx-auto ${isEven ? 'lg:mr-0' : 'lg:ml-0'}`}
                                        >
                                            <div className="flex items-center gap-4 mb-6">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${step.color}`}>
                                                    {step.icon}
                                                </div>
                                                <span className="text-sm font-bold uppercase tracking-wider text-slate-400">Step 0{step.id}</span>
                                            </div>

                                            <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">{step.title}</h3>
                                            <p className="text-lg text-slate-600 leading-relaxed mb-8">{step.desc}</p>

                                            <div className="flex items-center gap-2 text-blue-600 font-bold group-hover:gap-4 transition-all cursor-pointer">
                                                <span>Learn more</span>
                                                <ArrowRight className="w-5 h-5" />
                                            </div>
                                        </motion.div>
                                    </div>

                                    {/* Image Side */}
                                    <div className="flex-1 mt-12 lg:mt-0 px-6 lg:px-0">
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, rotate: isEven ? -2 : 2 }}
                                            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                                            viewport={{ once: true, margin: "-100px" }}
                                            whileHover={{ scale: 1.02, rotate: 0 }}
                                            transition={{ duration: 0.8 }}
                                            className="relative rounded-[3rem] overflow-hidden shadow-2xl border-4 border-slate-50 bg-slate-50 aspect-[4/3] group-hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] transition-all"
                                        >
                                            <Image
                                                src={step.img}
                                                alt={step.title}
                                                fill
                                                className="object-cover"
                                            />

                                            {/* Floating Badge */}
                                            <div className="absolute bottom-6 right-6 bg-white/90 backdrop-blur-md px-6 py-3 rounded-full shadow-lg border border-white/20">
                                                <span className="text-sm font-bold text-slate-900">{step.subtitle}</span>
                                            </div>
                                        </motion.div>
                                    </div>

                                </div>
                            )
                        })}
                    </div>
                </div>

            </div>
        </section>
    )
}
