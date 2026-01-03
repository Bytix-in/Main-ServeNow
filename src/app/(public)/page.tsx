'use client'

import { motion, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import Image from 'next/image'
import { useRef } from 'react'
import {
    ArrowRight, Check, Menu, QrCode, Sparkles, Zap, Shield,
    Smartphone, Globe, Layout, PenTool, MessageSquare, Heart,
    MoreHorizontal, Plus, GripVertical, Calendar, User, DollarSign,
    TrendingUp, CreditCard, Layers, Clock, MousePointer, Tablet
} from 'lucide-react'

import { Marquee } from '@/components/Marquee'
import KineticProcess from '@/components/KineticProcess'

export default function LandingPage() {
    const containerRef = useRef(null)
    const laptopSectionRef = useRef(null)

    const { scrollYProgress } = useScroll({
        target: laptopSectionRef,
        offset: ["start end", "end start"]
    })

    // "Sleep -> Stand -> Sleep" Animation
    const laptopRotateX = useTransform(scrollYProgress, [0, 0.5, 1], [-70, 0, 70])
    const laptopScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.8, 1, 0.8])
    const laptopOpacity = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0, 1, 1, 0])
    const laptopY = useTransform(scrollYProgress, [0, 0.5, 1], [100, 0, -100])

    return (
        <div ref={containerRef} className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 pb-20 overflow-x-hidden">

            {/* ---------------- HERO SECTION ---------------- */}
            {/* ---------------- HERO SECTION ---------------- */}
            <section className="relative container mx-auto px-6 pt-32 pb-32 z-10"> {/* Increased pb-32 for more space */}
                {/* Background Gradients (Subtle) */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-100/50 rounded-full blur-3xl -z-10 opacity-60" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-slate-100/50 rounded-full blur-3xl -z-10 opacity-60" />

                <div className="flex flex-col lg:flex-row items-end gap-16 relative">

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="flex-1 text-left relative pb-8 z-20"
                    >

                        <div className="inline-flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-full border border-blue-100 mb-8 shadow-sm">
                            <Sparkles className="w-4 h-4 text-blue-600 fill-blue-600" />
                            <span className="text-sm font-semibold text-blue-900 tracking-wide uppercase text-[11px]">The New Standard for Restaurants</span>
                        </div>

                        <h1 className="text-6xl lg:text-8xl font-bold text-slate-900 mb-8 leading-[1.1] tracking-tight">
                            One platform.<br />
                            <span className="text-blue-600 relative">
                                Zero chaos.
                            </span>
                        </h1>

                        <p className="text-xl lg:text-2xl text-slate-600 mb-10 leading-relaxed max-w-xl font-medium">
                            ServeNow isn't just another tool. It's the complete operating system that brings your menu, orders, and team into perfect sync. Stop juggling apps and start running your restaurant.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 relative z-10">
                            <Link href="/contact" className="inline-flex justify-center items-center bg-blue-600 text-white px-8 py-5 rounded-xl font-bold text-lg hover:bg-blue-700 transition-all duration-300 shadow-lg hover:shadow-blue-500/25 hover:-translate-y-1 ring-offset-2 focus:ring-2 ring-blue-600">
                                Get Started Free
                                <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                            <Link href="/contact" className="inline-flex justify-center items-center bg-white text-slate-900 px-8 py-5 rounded-xl font-bold text-lg border border-slate-200 hover:bg-slate-50 transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-1">
                                View Live Demo
                            </Link>
                        </div>

                        <div className="mt-10 flex items-center gap-4 text-sm text-slate-500 font-medium">
                            <div className="flex -space-x-3">
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-slate-200" />
                                ))}
                            </div>
                            <p>Trusted by <span className="text-slate-900 font-bold">500+</span> modern restaurants</p>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 1, delay: 0.2 }}
                        className="flex-1 w-full relative z-0"
                    >
                        <Image
                            src="/owner-waiter-chef.png"
                            alt="Restaurant team"
                            width={1000}
                            height={1000}
                            className="w-full h-auto object-contain scale-[2.5] -translate-x-4 -translate-y-36 relative -z-10"
                            priority
                        />
                    </motion.div>
                </div>
            </section>


            {/* ---------------- SECTION 1.1: COMMAND CENTER (LAPTOP REVEAL) ---------------- */}
            <section
                ref={laptopSectionRef}
                className="min-h-[150vh] flex items-center justify-center bg-slate-900 text-white relative py-20"
            >
                {/* Background Grid */}
                <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
                <div className="absolute top-0 w-full h-32 bg-gradient-to-b from-white to-transparent opacity-10" />

                <div className="container mx-auto px-6 text-center relative z-10 sticky top-20">
                    <h2 className="text-4xl lg:text-5xl font-bold mb-8">
                        Your entire business, <br />
                        <span className="text-blue-400">at your fingertips.</span>
                    </h2>
                    <p className="text-slate-400 text-lg mb-16 max-w-2xl mx-auto">
                        From real-time sales data to detailed inventory tracking, the ServeNow Dashboard gives you the God-mode view of your restaurant operations.
                    </p>

                    {/* DYNAMIC LAPTOP REVEAL */}
                    <div className="perspective-1000 max-w-5xl mx-auto relative px-4" style={{ perspective: '1500px' }}>

                        {/* LEFT: TABLET SLIDING IN (BIGGER + FRAMED) */}
                        <motion.div
                            style={{
                                x: useTransform(scrollYProgress, [0, 0.5, 1], [-500, -50, -500]),
                                opacity: useTransform(scrollYProgress, [0, 0.3, 0.8, 1], [0, 1, 1, 0]),
                                y: useTransform(scrollYProgress, [0, 0.5, 1], [100, 50, 100]),
                            }}
                            className="absolute -left-32 top-1/2 -translate-y-1/2 w-[34rem] z-20 hidden lg:block"
                        >
                            <Image
                                src="/Tab (1).png"
                                alt="Kitchen Display System"
                                width={800}
                                height={600}
                                className="w-full h-auto drop-shadow-2xl rounded-[1.5rem] border-[10px] border-slate-900 bg-slate-900"
                            />
                        </motion.div>

                        {/* CENTER: LAPTOP */}
                        <motion.div
                            style={{
                                rotateX: laptopRotateX,
                                scale: laptopScale,
                                opacity: laptopOpacity,
                                y: laptopY,
                                transformStyle: 'preserve-3d'
                            }}
                            className="relative w-full origin-bottom z-10"
                        >
                            <div className="absolute -inset-10 bg-blue-500/20 rounded-full blur-[100px] -z-10" />
                            <Image
                                src="/laptop (1).png"
                                alt="ServeNow Dashboard on Laptop"
                                width={1200}
                                height={800}
                                className="w-full h-auto rounded-xl shadow-2xl border border-white/10"
                                priority
                            />
                        </motion.div>

                        {/* RIGHT: MOBILE SLIDING IN (MOVED LEFT) */}
                        <motion.div
                            style={{
                                x: useTransform(scrollYProgress, [0, 0.5, 1], [400, 50, 400]), // Moved closer (120 -> 50)
                                opacity: useTransform(scrollYProgress, [0, 0.3, 0.8, 1], [0, 1, 1, 0]),
                                y: useTransform(scrollYProgress, [0, 0.5, 1], [-100, -180, -100]),
                            }}
                            className="absolute -right-24 top-1/4 -translate-y-1/2 w-64 z-20 hidden lg:block"
                        >
                            <Image
                                src="/customer-menu.jpeg"
                                alt="Mobile Menu"
                                width={350}
                                height={700}
                                className="w-full h-auto drop-shadow-2xl rounded-[2.5rem] border-[8px] border-slate-900 bg-slate-900"
                            />
                        </motion.div>
                    </div>
                </div>
            </section>





            {/* ---------------- SECTION 1.2: HOW IT WORKS (KINETIC) ---------------- */}
            <KineticProcess />



            {/* ---------------- SECTION 1.25: FEATURES MARQUEE ---------------- */}
            <section className="py-0 bg-white border-y border-slate-100">
                <Marquee items={[
                    "Zero Chaos",
                    "Real-time Sync",
                    "Role Management",
                    "Prep Timers",
                    "Kitchen Hub",
                    "Instant QR",
                    "Mobile First Design",
                    "Blazing Fast",
                    "Easy Pay",
                    "Live Menu Updates",
                    "Data Driven",
                    "Automated Reports"
                ]} />
            </section>


            {/* ---------------- SECTION 2: OPERATIONS (KANBAN BOARD) ---------------- */}
            <section className="py-32 container mx-auto px-6 overflow-hidden bg-white">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div className="order-2 lg:order-1 relative isolate">
                        {/* Decor: Lady Image */}
                        <div className="hidden lg:block absolute -top-64 left-10 w-[200px] h-[260px] z-20 opacity-100 pointer-events-none select-none">
                            <Image
                                src="/lady.png"
                                alt="ServeNow User"
                                fill
                                className="object-contain object-bottom"
                            />
                        </div>

                        {/* INTERACTIVE KANBAN BOARD MOCKUP */}
                        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 shadow-xl relative z-10">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Column 1: New Orders */}
                                <div className="bg-slate-200/50 rounded-xl p-3 border border-slate-200">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">New Orders (3)</span>
                                    </div>
                                    <div className="space-y-3">
                                        <motion.div whileHover={{ y: -2 }} className="bg-white p-3 rounded-lg shadow-sm border border-slate-100 border-l-4 border-l-blue-500 cursor-grab">
                                            <div className="flex justify-between mb-2">
                                                <span className="font-bold text-slate-800 text-sm">Table 4</span>
                                                <span className="text-[10px] text-slate-400">2m</span>
                                            </div>
                                            <p className="text-xs text-slate-600">2x Spicy Ramen</p>
                                        </motion.div>
                                        <motion.div whileHover={{ y: -2 }} className="bg-white p-3 rounded-lg shadow-sm border border-slate-100 border-l-4 border-l-blue-500 cursor-grab">
                                            <div className="flex justify-between mb-2">
                                                <span className="font-bold text-slate-800 text-sm">Pickup #24</span>
                                                <span className="text-[10px] text-slate-400">5m</span>
                                            </div>
                                            <p className="text-xs text-slate-600">1x Poke Bowl</p>
                                        </motion.div>
                                    </div>
                                </div>
                                {/* Column 2: Cooking */}
                                <div className="bg-slate-200/50 rounded-xl p-3 border border-slate-200">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cooking (2)</span>
                                    </div>
                                    <div className="space-y-3">
                                        <motion.div whileHover={{ y: -2 }} className="bg-white p-3 rounded-lg shadow-sm border border-slate-100 border-l-4 border-l-yellow-500 cursor-grab">
                                            <div className="flex justify-between mb-2">
                                                <span className="font-bold text-slate-800 text-sm">Table 12</span>
                                                <span className="text-[10px] text-slate-400">12m</span>
                                            </div>
                                            <p className="text-xs text-slate-600 mb-2">FAMILY FEAST: 4x Burgers...</p>
                                            <div className="flex gap-1">
                                                <div className="w-5 h-5 rounded-full bg-slate-200 text-[8px] flex items-center justify-center">MK</div>
                                                <div className="w-5 h-5 rounded-full bg-slate-200 text-[8px] flex items-center justify-center">JD</div>
                                            </div>
                                        </motion.div>
                                    </div>
                                </div>
                            </div>
                            {/* Floating Cursor Effect */}
                            <motion.div
                                animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
                                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                className="absolute bottom-10 right-10 pointer-events-none"
                            >
                                <MousePointer className="w-6 h-6 text-slate-900 fill-slate-900 stroke-white" />
                                <div className="bg-slate-900 text-white text-[10px] px-2 py-1 rounded ml-4">Drag to cook</div>
                            </motion.div>
                        </div>
                    </div>

                    <div className="order-1 lg:order-2">
                        <div className="inline-block px-3 py-1 bg-blue-50 rounded-full text-blue-600 text-xs font-bold uppercase tracking-wider mb-4 border border-blue-100">
                            Operations
                        </div>
                        <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-6">
                            Run your kitchen <br />like a <span className="text-blue-600">tech startup</span>.
                        </h2>
                        <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                            Ditch the paper tickets. Move orders through your kitchen with a drag-and-drop KDS (Kitchen Display System) that keeps everyone in sync—whether they're at the pass, on the floor, or in the office.
                        </p>
                        <div className="space-y-4">
                            {[
                                { t: "Real-time Sync", d: "Changes update instantly on all devices." },
                                { t: "Role Management", d: "Custom permissions for chefs, waiters, and owners." },
                                { t: "Prep Timers", d: "Track exactly how long each dish takes." }
                            ].map((item, i) => (
                                <div key={i} className="flex gap-4">
                                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                                        <Check className="w-5 h-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-lg">{item.t}</h4>
                                        <p className="text-slate-500">{item.d}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>


            {/* ---------------- SECTION 2.5: KITCHEN HUB (TABLET REVEAL) ---------------- */}
            <section className="py-32 bg-slate-50 border-y border-slate-200 overflow-hidden">
                <div className="container mx-auto px-6">
                    <div className="flex flex-col lg:flex-row items-center gap-20">

                        <div className="flex-1">
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-100 rounded-full text-orange-700 text-xs font-bold uppercase tracking-wider mb-6 border border-orange-200">
                                <Tablet className="w-4 h-4" />
                                Kitchen Hub
                            </div>
                            <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-6">
                                Built for the <br /><span className="text-blue-600">heat of the moment</span>.
                            </h2>
                            <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                                Our dedicated Kitchen Tablet Interface is water-resistant, high-contrast, and designed for large fingers moving fast. Chefs love it because it just works.
                            </p>

                            <div className="flex gap-4 mb-8">
                                <div className="bg-white px-6 py-4 rounded-xl shadow-sm border border-slate-100 flex-1 text-center">
                                    <div className="text-3xl font-bold text-slate-900 mb-1">100%</div>
                                    <div className="text-xs text-slate-500 font-bold uppercase">Uptime</div>
                                </div>
                                <div className="bg-white px-6 py-4 rounded-xl shadow-sm border border-slate-100 flex-1 text-center">
                                    <div className="text-3xl font-bold text-slate-900 mb-1">&lt;0.5s</div>
                                    <div className="text-xs text-slate-500 font-bold uppercase">Latency</div>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 relative w-full flex justify-center">
                            <motion.div
                                initial={{ y: 20, opacity: 0 }}
                                whileInView={{ y: 0, opacity: 1 }}
                                transition={{ duration: 1 }}
                                className="relative z-10"
                            >
                                <motion.div
                                    animate={{ y: [0, -20, 0] }}
                                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                                >
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-orange-500/20 rounded-full blur-[80px] -z-10" />
                                    <Image
                                        src="/Tab (1).png"
                                        alt="ServeNow Kitchen Tablet Interface"
                                        width={800}
                                        height={600}
                                        className="w-full max-w-lg h-auto drop-shadow-2xl rounded-[2rem] border-8 border-slate-900"
                                    />
                                    {/* Notification Badge Badge */}
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        whileInView={{ scale: 1 }}
                                        transition={{ delay: 1, type: "spring" }}
                                        className="absolute -top-4 -right-4 bg-red-500 text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shadow-lg border-4 border-slate-50 z-20"
                                    >
                                        3
                                    </motion.div>
                                </motion.div>
                            </motion.div>
                        </div>

                    </div>
                </div>
            </section>


            {/* ---------------- SECTION 3: EXPERIENCE (BENTO GRID) ---------------- */}
            <section className="py-32 bg-white relative">
                <div className="container mx-auto px-6 relative z-10">
                    <div className="text-center max-w-3xl mx-auto mb-20">
                        <div className="inline-block px-3 py-1 bg-blue-100 rounded-full text-blue-700 text-xs font-bold uppercase tracking-wider mb-4 border border-blue-200">Experience</div>
                        <h2 className="text-5xl font-bold text-slate-900 mb-6">Designed for <span className="text-blue-600">delight</span>.</h2>
                        <p className="text-xl text-slate-600 leading-relaxed">
                            Every pixel is crafted to ensure your customers have a seamless ordering experience. Fast, intuitive, and visually stunning.
                        </p>
                    </div>

                    {/* BENTO GRID */}
                    <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-3 gap-6 h-auto md:h-[800px]">
                        {/* CELL 1: QR CODE */}
                        <motion.div
                            whileHover={{ scale: 0.99 }}
                            className="md:col-span-1 md:row-span-2 bg-slate-50 rounded-3xl p-8 flex flex-col items-center text-center shadow-lg shadow-slate-200/50 border border-slate-100"
                        >
                            <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mb-8 shadow-blue-500/30 shadow-lg">
                                <QrCode className="w-10 h-10 text-white" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 mb-4">Instant QR</h3>
                            <p className="text-slate-500 leading-relaxed">
                                No app download needed. Customers scan the code and land instantly on your beautiful digital menu.
                            </p>
                        </motion.div>

                        {/* CELL 2: MOBILE MOCKUP */}
                        <motion.div
                            whileHover={{ scale: 0.99 }}
                            className="md:col-span-2 md:row-span-2 bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl p-8 relative overflow-hidden shadow-xl shadow-blue-900/20 text-white flex items-center justify-center"
                        >
                            <div className="absolute top-8 left-8 z-10 max-w-xs">
                                <h3 className="text-3xl font-bold mb-3">Mobile First Design</h3>
                                <p className="text-blue-100 leading-relaxed">
                                    Optimized for every screen size. Large touch targets, clear typography, and buttery smooth animations.
                                </p>
                            </div>
                            <div className="relative w-56 rotate-12 translate-y-32 translate-x-16 shadow-2xl rounded-[3rem] border-8 border-slate-900 bg-white overflow-hidden">
                                <Image
                                    src="/customer-menu.jpeg"
                                    alt="Mobile UI"
                                    width={300}
                                    height={600}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </motion.div>

                        {/* CELL 3: LIGHTNING FAST */}
                        <motion.div
                            whileHover={{ scale: 0.99 }}
                            className="md:col-span-1 md:row-span-1 bg-white rounded-3xl p-8 flex flex-col justify-between border border-slate-100 shadow-sm"
                        >
                            <Zap className="w-8 h-8 text-blue-600" />
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 mb-1">Blazing Fast</h3>
                                <p className="text-slate-500 text-sm">Under 100ms load times ensuring no customer waits.</p>
                            </div>
                        </motion.div>

                        {/* CELL 4: PAYMENTS */}
                        <motion.div
                            whileHover={{ scale: 0.99 }}
                            className="md:col-span-1 md:row-span-1 bg-white rounded-3xl p-8 flex flex-col justify-between border border-slate-100 shadow-sm"
                        >
                            <CreditCard className="w-8 h-8 text-blue-600" />
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 mb-1">Easy Pay</h3>
                                <p className="text-slate-500 text-sm">Integrates with UPI, Cards, and Digital Wallets.</p>
                            </div>
                        </motion.div>

                        {/* CELL 5: MENU MANAGEMENT */}
                        <motion.div
                            whileHover={{ scale: 0.99 }}
                            className="md:col-span-2 md:row-span-1 bg-slate-900 text-white rounded-3xl p-8 flex items-center justify-between shadow-xl"
                        >
                            <div className="max-w-xs">
                                <h3 className="text-2xl font-bold mb-3">Live Menu Updates</h3>
                                <p className="text-slate-400">
                                    Out of stock? Update items instantly across all connected devices in real-time.
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-2xl animate-bounce delay-100">🥑</div>
                                <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-2xl animate-bounce delay-200">🍔</div>
                            </div>
                        </motion.div>

                        {/* CELL 6: ANALYTICS PREVIEW */}
                        <motion.div
                            whileHover={{ scale: 0.99 }}
                            className="md:col-span-2 md:row-span-1 bg-slate-50 rounded-3xl p-8 flex items-center justify-between border border-slate-100 shadow-sm"
                        >
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingUp className="w-5 h-5 text-green-500" />
                                    <span className="text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded text-sm">+24% Revenue</span>
                                </div>
                                <h3 className="text-2xl font-bold text-slate-900 mb-1">Data Driven</h3>
                                <p className="text-slate-500 text-sm">Make smarter decisions based on actual sales data.</p>
                            </div>
                            <div className="h-16 flex items-end gap-1">
                                <div className="w-4 bg-slate-200 h-8 rounded-t-sm" />
                                <div className="w-4 bg-slate-300 h-10 rounded-t-sm" />
                                <div className="w-4 bg-blue-200 h-14 rounded-t-sm" />
                                <div className="w-4 bg-blue-400 h-12 rounded-t-sm" />
                                <div className="w-4 bg-blue-600 h-16 rounded-t-sm shadow-lg shadow-blue-500/30" />
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>


            {/* ---------------- SECTION 4: GROWTH (DATABASE VIEW) ---------------- */}
            <section className="py-32 container mx-auto px-6 overflow-hidden bg-white border-t border-slate-100">
                <div className="flex flex-col lg:flex-row gap-16 items-center">
                    <div className="flex-1">
                        <div className="inline-block px-3 py-1 bg-blue-50 rounded-full text-blue-600 text-xs font-bold uppercase tracking-wider mb-4 border border-blue-100">Analytics</div>
                        <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-6">
                            Your business, <br /><span className="text-blue-600">quantified</span>.
                        </h2>
                        <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                            Stop guessing. Track every metric that matters. From daily revenue to top-selling items, get the insights you need to grow—presented in a clean, comprehensive dashboard.
                        </p>
                        <ul className="space-y-4">
                            {[
                                "Automated daily PDF reports sent to your email.",
                                "Customer intent and retention tracking.",
                                "Detailed inventory cost analysis and prediction."
                            ].map((item, i) => (
                                <li key={i} className="flex items-start gap-4">
                                    <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center mt-1">
                                        <Check className="w-3 h-3 text-blue-600" />
                                    </div>
                                    <span className="text-slate-700 font-medium text-lg">{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* MOCKUP: DATABASE TABLE */}
                    <div className="flex-1 w-full max-w-2xl">
                        <div className="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden text-sm ring-1 ring-slate-900/5">
                            {/* Table Header */}
                            <div className="bg-slate-50 border-b border-slate-200 grid grid-cols-4 p-4 font-semibold text-slate-500 uppercase text-xs tracking-wider">
                                <div className="flex items-center gap-2">Date</div>
                                <div className="flex items-center gap-2">Revenue</div>
                                <div className="flex items-center gap-2">Guests</div>
                                <div className="flex items-center gap-2">Status</div>
                            </div>
                            {[
                                { date: "Oct 24, 2024", rev: "$1,240.50", guests: "142", status: "High", color: "bg-green-100 text-green-700 ring-green-600/20" },
                                { date: "Oct 23, 2024", rev: "$985.20", guests: "98", status: "Average", color: "bg-blue-100 text-blue-700 ring-blue-600/20" },
                                { date: "Oct 22, 2024", rev: "$1,450.00", guests: "156", status: "Peak", color: "bg-purple-100 text-purple-700 ring-purple-600/20" },
                                { date: "Oct 21, 2024", rev: "$890.75", guests: "89", status: "Low", color: "bg-slate-100 text-slate-700 ring-slate-600/20" },
                                { date: "Oct 20, 2024", rev: "$1,120.30", guests: "120", status: "High", color: "bg-green-100 text-green-700 ring-green-600/20" },
                            ].map((row, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, x: -20 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="grid grid-cols-4 p-4 border-b border-slate-100 hover:bg-blue-50/50 transition-colors items-center"
                                >
                                    <div className="font-medium text-slate-900">{row.date}</div>
                                    <div className="font-mono text-slate-600">{row.rev}</div>
                                    <div className="text-slate-500">{row.guests}</div>
                                    <div>
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ring-1 ring-inset ${row.color}`}>{row.status}</span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>





            {/* ---------------- SECTION 6: CTA FOOTER ---------------- */}
            <section className="py-32 w-full text-center relative overflow-hidden bg-white">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-50 rounded-full blur-[120px] -z-10" />

                {/* Decor: Cook Image Left */}
                <div className="hidden lg:block absolute bottom-0 left-0 w-[400px] lg:w-[700px] h-[500px] lg:h-[800px] translate-y-12 lg:translate-x-0 opacity-100 pointer-events-none select-none z-0">
                    <Image
                        src="/Cook.png"
                        alt="ServeNow Chef"
                        fill
                        className="object-contain object-bottom"
                    />
                </div>

                {/* Decor: Cook Image Right */}
                <div className="hidden lg:block absolute bottom-0 right-0 w-[400px] lg:w-[700px] h-[500px] lg:h-[800px] translate-y-12 lg:translate-x-0 opacity-100 pointer-events-none select-none z-0">
                    <Image
                        src="/Cook.png"
                        alt="ServeNow Chef"
                        fill
                        className="object-contain object-bottom -scale-x-100"
                    />
                </div>

                <div className="max-w-4xl mx-auto px-6 relative z-10">
                    <h2 className="text-5xl lg:text-7xl font-bold text-slate-900 mb-8 tracking-tight">
                        Ready to get <span className="text-blue-600">organized</span>?
                    </h2>
                    <div className="flex flex-col sm:flex-row justify-center gap-4">
                        <Link href="/contact" className="inline-flex justify-center items-center bg-slate-900 text-white px-10 py-5 rounded-2xl font-bold text-xl hover:bg-black transition-all duration-300 shadow-2xl hover:-translate-y-1 ring-offset-2 ring-slate-900">
                            Start Free Trial
                            <ArrowRight className="ml-2 h-6 w-6" />
                        </Link>
                    </div>
                    <p className="mt-8 text-slate-400 text-sm">No credit card required • Cancel anytime</p>
                </div>
            </section>

        </div>
    )
}
