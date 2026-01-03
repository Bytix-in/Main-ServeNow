'use client'

import { motion } from 'framer-motion'
import { Zap, QrCode, Clock, TrendingUp, ArrowUpRight } from 'lucide-react'
import Image from 'next/image'

const features = [
    {
        id: 0,
        title: "Connect",
        subtitle: "The Foundation",
        desc: "Sync your complete menu and inventory in seconds.",
        icon: <Zap className="w-5 h-5 text-white" />,
        color: "bg-slate-900",
        img: "/owner-waiter-chef.png",
        className: "md:col-span-1"
    },
    {
        id: 1,
        title: "Order",
        subtitle: "The Spark",
        desc: "Customers scan a QR code and order instantly. No app downloads, no friction.",
        icon: <QrCode className="w-5 h-5 text-white" />,
        color: "bg-blue-600",
        img: "/customer-menu.jpeg",
        className: "md:col-span-2"
    },
    {
        id: 2,
        title: "Prepare",
        subtitle: "The Engine",
        desc: "Orders fire straight to the kitchen. Chefs see exactly what to cook and when.",
        icon: <Clock className="w-5 h-5 text-white" />,
        color: "bg-orange-500",
        img: "/Tab (1).png",
        className: "md:col-span-2"
    },
    {
        id: 3,
        title: "Grow",
        subtitle: "The Result",
        desc: "Watch your revenue grow with automated marketing and analytics.",
        icon: <TrendingUp className="w-5 h-5 text-white" />,
        color: "bg-green-600",
        img: "/laptop (1).png",
        className: "md:col-span-1"
    }
]

export default function BentoGrid() {
    return (
        <section className="py-24 bg-white">
            <div className="container mx-auto px-6">

                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
                        How <span className="text-blue-600">ServeNow</span> works.
                    </h2>
                    <p className="text-lg text-slate-500">
                        A complete ecosystem for modern restaurants.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[400px]">
                    {features.map((feature, i) => (
                        <motion.div
                            key={feature.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: i * 0.1 }}
                            viewport={{ once: true }}
                            className={`group relative rounded-[2.5rem] overflow-hidden bg-slate-50 border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 ${feature.className}`}
                        >
                            {/* Content */}
                            <div className="absolute inset-0 z-20 p-8 flex flex-col justify-between pointer-events-none">
                                <div className="flex justify-between items-start">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${feature.color} shadow-lg`}>
                                        {feature.icon}
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white p-2 rounded-full shadow-md">
                                        <ArrowUpRight className="w-5 h-5 text-slate-900" />
                                    </div>
                                </div>

                                <div>
                                    <div className="inline-block px-3 py-1 rounded-full bg-white/50 backdrop-blur-md border border-white/20 text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                                        {feature.subtitle}
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900 mb-2">{feature.title}</h3>
                                    <p className="text-slate-600 font-medium leading-relaxed max-w-sm">
                                        {feature.desc}
                                    </p>
                                </div>
                            </div>

                            {/* Image Background */}
                            <div className="absolute inset-0 z-10 opacity-50 group-hover:opacity-40 transition-opacity bg-gradient-to-t from-white via-transparent to-transparent" />

                            <div className="absolute inset-0 z-0">
                                <Image
                                    src={feature.img}
                                    alt={feature.title}
                                    fill
                                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                            </div>
                        </motion.div>
                    ))}
                </div>

            </div>
        </section>
    )
}
