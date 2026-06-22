import React, { useState, useEffect } from 'react';
import { Wifi, Signal, Battery, Home, Clock, PhoneCall, Radio, Smartphone, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AndroidFrameProps {
  children: React.ReactNode;
  onHomeClick?: () => void;
  isMuted: boolean;
  toggleMute: () => void;
  highScore: number;
}

export default function AndroidFrame({
  children,
  onHomeClick,
  isMuted,
  toggleMute,
  highScore
}: AndroidFrameProps) {
  const [currentTime, setCurrentTime] = useState('');
  const [batteryLevel, setBatteryLevel] = useState(87);
  const [connectionType, setConnectionType] = useState<'wifi' | 'cellular'>('wifi');
  const [showGuide, setShowGuide] = useState(false);

  // Keep phone time synced up with real-world clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setCurrentTime(`${hours}:${minutes}`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Slowly simulate batteries draining
  useEffect(() => {
    const timer = setInterval(() => {
      setBatteryLevel((prev) => (prev > 5 ? prev - 1 : 100));
    }, 45000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-950 p-4 md:p-8 select-none font-sans overflow-hidden">
      {/* Decorative ambient background flares */}
      <div className="absolute top-[10%] left-[15%] w-72 h-72 bg-neutral-900 rounded-full filter blur-[100px] opacity-40 -z-10" />
      <div className="absolute bottom-[15%] right-[10%] w-80 h-80 bg-zinc-900 rounded-full filter blur-[120px] opacity-30 -z-10" />

      {/* Main Container Wrapper: Desktop Layout has columns, mobile focuses on the device */}
      <div className="flex flex-col xl:flex-row items-center justify-center gap-8 w-full max-w-6xl">
        
        {/* Left Side: Game Branding Panel (for desktop visitors) */}
        <div className="hidden xl:flex flex-col justify-center text-right text-gray-100 max-w-sm ml-6 font-sans">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            <span className="px-3 py-1 text-xs font-mono tracking-widest bg-zinc-800 text-zinc-400 rounded-full uppercase">
              شبیه‌ساز رسمی اندروید
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-white font-sans md:text-4xl text-right">
              پرواز توپ سفید دایره‌ای
            </h1>
            <p className="text-zinc-400 text-sm leading-relaxed text-right font-sans">
              یک طراحی منحصر‌به‌فرد سبک مینیمال سیاه و سفید. توپ سفید دایره‌ای خود را روی خط سیاه زمین کنترل کنید، با کلیک موانع را دور بزنید و امتیاز بگیرید.
            </p>

            <div className="pt-4 border-t border-neutral-800 space-y-3 font-sans text-xs">
              <div className="flex items-center justify-end gap-2 text-zinc-400">
                <span className="font-mono text-zinc-200">{highScore}</span>
                <span>رکورد کلی بازی شما:</span>
              </div>
              <div className="flex items-center justify-end gap-2 text-zinc-400">
                <span>کنترل کلیک:</span>
                <span className="px-2 py-0.5 bg-neutral-800 rounded text-zinc-300 font-mono">Tap / Click / Spacebar</span>
              </div>
            </div>

            {/* Android Information Badge */}
            <div className="bg-neutral-900/50 border border-neutral-800 p-4 rounded-xl mt-4 space-y-2 text-right">
              <h3 className="font-semibold text-zinc-200 text-sm flex items-center justify-end gap-2">
                <span>ویژگی‌های شبیه‌ساز</span>
                <Smartphone className="w-4 h-4 text-emerald-500" />
              </h3>
              <ul className="text-zinc-500 text-xs space-y-1">
                <li>• دکمه هوم پایین صفحه خروج به منو است</li>
                <li>• موتور صدای داخلی فرکانسی وب‌آدیو</li>
                <li>• شبیه‌سازی لمس روان موبایل اندروید</li>
              </ul>
            </div>
          </motion.div>
        </div>

        {/* Center: The High-Fidelity Android Hardware Device */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: 'spring', damping: 25 }}
          className="relative xl:mx-0 mx-auto"
          id="android-emulator"
        >
          {/* Phone Shell Border */}
          <div className="relative w-[360px] h-[720px] md:w-[390px] md:h-[780px] rounded-[48px] border-[10px] border-neutral-800 bg-neutral-950 shadow-[0_0_80px_rgba(255,255,255,0.03),0_30px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-zinc-700 overflow-hidden flex flex-col">
            
            {/* Phone Top Notch Speaker Grill */}
            <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-28 h-4 rounded-full bg-neutral-900 flex justify-center items-center z-50">
              <div className="w-12 h-1 bg-neutral-800 rounded-full" />
            </div>

            {/* Android Status Bar */}
            <div className="h-11 bg-black px-6 pt-2 flex items-center justify-between z-40 relative text-white text-xs font-medium font-sans select-none border-b border-neutral-900/10">
              {/* Left Side: Clock */}
              <div className="flex items-center gap-1">
                <span className="font-mono text-xs">{currentTime || '12:00'}</span>
              </div>

              {/* Middle: Hole-punch Camera Eye cutout */}
              <div className="absolute top-3 left-1/2 transform -translate-x-1/2 w-4 h-4 rounded-full bg-neutral-900 flex items-center justify-center ring-1 ring-neutral-800/30">
                <div className="w-1.5 h-1.5 rounded-full bg-neutral-950" />
              </div>

              {/* Right Side: Icons Indicators (Cellular, Wifi, Vol, Battery) */}
              <div className="flex items-center gap-2">
                <button 
                  onClick={toggleMute}
                  className="hover:scale-105 transition active:opacity-70 p-0.5 rounded text-zinc-400 hover:text-white"
                  title={isMuted ? "وصل صدا" : "قطع صدا"}
                  id="mute-button"
                >
                  {isMuted ? (
                    <span className="text-[10px] font-mono text-rose-500 bg-rose-950/20 px-1 py-0.5 rounded">MUTE</span>
                  ) : (
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/20 px-1 py-0.5 rounded">AUDIO</span>
                  )}
                </button>
                <Signal className="w-3.5 h-3.5 text-zinc-400" />
                <Wifi className="w-3.5 h-3.5 text-zinc-300" />
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-zinc-400 font-mono font-normal">{batteryLevel}%</span>
                  <Battery className="w-[18px] h-[18px] text-emerald-400 fill-emerald-500/10" />
                </div>
              </div>
            </div>

            {/* Main Application Frame Window */}
            <div className="flex-1 w-full bg-black relative overflow-hidden flex flex-col">
              {children}
            </div>

            {/* Bottom Interactive Navigation / Gesture Bar */}
            <div className="h-10 bg-black flex items-center justify-center gap-16 border-t border-neutral-900/50 z-40 relative">
              {/* Left arrow / Back utility */}
              <button 
                onClick={() => setShowGuide(!showGuide)}
                className="text-zinc-500 hover:text-white transition active:scale-90"
                title="راهنمای کلیدها"
                id="guide-button"
              >
                <HelpCircle className="w-5 h-5" />
              </button>

              {/* Android Home Circle Button */}
              <button
                onClick={onHomeClick}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-neutral-900 transition active:scale-95"
                title="دکمه منوی اصلی"
                id="home-button"
              >
                <div className="w-3.5 h-3.5 rounded-full border-2 border-zinc-400 hover:border-white transition" />
              </button>

              {/* Switch active button outline */}
              <button 
                onClick={() => setConnectionType(c => c === 'wifi' ? 'cellular' : 'wifi')}
                className="text-zinc-500 hover:text-white transition active:scale-90"
                title="تغییر شبکه اینترنت"
                id="network-toggle"
              >
                <Radio className={`w-5 h-5 ${connectionType === 'cellular' ? 'text-zinc-500' : 'text-emerald-500'}`} />
              </button>
            </div>

            {/* Mini Gesture Navigation Bar */}
            <div className="h-[5px] bg-black pb-1.5 flex justify-center w-full">
              <div className="w-24 h-[4px] rounded-full bg-zinc-600" />
            </div>
          </div>

          {/* Guide Popup overlay within Emulator */}
          <AnimatePresence>
            {showGuide && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute inset-[44px] rounded-[38px] bg-zinc-950/95 border border-zinc-800 p-6 flex flex-col justify-between text-right text-gray-200 z-50 overflow-y-auto"
                style={{ direction: 'rtl' }}
              >
                <div className="space-y-4 font-sans pt-6">
                  <h3 className="text-xl font-bold text-white border-b border-zinc-800 pb-2 flex items-center gap-2">
                    📖 راهنمای بازی توپ سفید
                  </h3>
                  
                  <div className="space-y-3 text-sm leading-relaxed">
                    <p className="text-zinc-300">
                      این یک بازی بی‌انتها (Endless Runner) است که بر پایه قوانین فیزیک کار می‌کند!
                    </p>
                    
                    <div className="bg-zinc-900/40 p-3 rounded-lg border border-zinc-800 text-xs text-zinc-400 space-y-1">
                      <p className="font-semibold text-white mb-1">🎮 نحوه بازی:</p>
                      <p>۱. با کلیک، ضربه زدن، یا دکمه <span className="font-mono text-white bg-zinc-800 px-1 rounded">Space</span> روی کیبورد بپرید.</p>
                      <p>۲. شما امکان <b className="text-white">پرش دوبل (دوبار پشت سرهم)</b> را دارید تا از موانع بلند بگذرید.</p>
                      <p>۳. برای فرود آمدن سریع‌تر، می‌توانید همزمان به پایین بکشید (Swipe/Drag Down) یا کلیدها را رها کنید.</p>
                    </div>

                    <p className="text-xs text-zinc-400">
                      هرچه بیشتر به جلو بروید، سرعت حرکت زمین بیشتر شده و عبور از موانع دشوارتر و هیجان‌انگیزتر می‌شود! رکوردهای خود را ارتقا دهید.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowGuide(false)}
                  className="w-full py-2 bg-white text-black font-semibold rounded-xl text-center hover:bg-zinc-200 transition"
                  id="close-guide-button"
                >
                  فهمیدم، شروع بازی!
                </button>
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>

        {/* Right Side: Quick Specs / Instructions */}
        <div className="hidden xl:flex flex-col justify-center text-left text-gray-100 max-w-sm mr-6">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-4 text-right align-middle"
          >
            <span className="px-3 py-1 text-xs font-mono tracking-widest bg-zinc-800 text-zinc-400 rounded-full uppercase">
              مشخصات شبیه‌ساز اندروید
            </span>
            <div className="bg-neutral-900/40 border border-neutral-800 p-4 rounded-xl space-y-3 font-sans" style={{ direction: 'rtl' }}>
              <h2 className="text-lg font-bold text-zinc-100 border-b border-neutral-800 pb-1.5">کالیبراسیون سخت‌افزار</h2>
              <ul className="text-xs text-zinc-400 space-y-2 leading-relaxed">
                <li>🔋 <span className="font-bold">باتری:</span> شبیه‌ساز باتری زنده با تخلیه هوشمند زمان بازی</li>
                <li>🔊 <span className="font-bold">سیستم صدا:</span> تولید صدا بر پایه فرکانس سینوسی بدون نیاز به فایل رسانه‌ای جداگانه</li>
                <li>📱 <span className="font-bold">رزولوشن:</span> هماهنگی ماتریکس ۲ بعدی تصویر بر اساس متغیرهای بوم (Canvas) پرسرعت ۶۰ فریم</li>
              </ul>
            </div>

            <div className="text-xs text-zinc-500 text-right leading-relaxed font-sans" style={{ direction: 'rtl' }}>
              طراحی شده بر اساس الگوهای نئون متضاد بالا تا روی صفحات نمایش‌های اولد (OLED) موبایل هم فوق‌العاده دیده شود.
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
