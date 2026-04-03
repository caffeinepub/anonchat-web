import { useNavigate } from "@tanstack/react-router";
import {
  Globe,
  LogOut,
  MessageCircle,
  Search,
  Shield,
  Users,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";

// Silence unused import warnings for icons used in feature pills
void Users;
void Search;

const SAFETY_TIPS = [
  "Never share personal information like your real name or address.",
  "If someone makes you uncomfortable, use the Report or Block button.",
  "Keep conversations respectful — treat others as you'd like to be treated.",
  "Remember: the other person is a real human being.",
];

const COLORS_PREVIEW = [
  "oklch(0.645 0.169 23.1)",
  "oklch(0.834 0.141 85.4)",
  "oklch(0.562 0.25 282.5)",
];

export default function HomePage() {
  const navigate = useNavigate();
  const { actor } = useActor();
  const [searching, setSearching] = useState(false);
  const [dots, setDots] = useState(".");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dotIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const userId = localStorage.getItem("anonchat_userId") || "";
  const profileRaw = localStorage.getItem("anonchat_profile");
  const profile = profileRaw
    ? JSON.parse(profileRaw)
    : { gender: "unknown", age: 0 };

  // Animate dots while searching
  useEffect(() => {
    if (searching) {
      dotIntervalRef.current = setInterval(() => {
        setDots((prev) => (prev.length >= 3 ? "." : `${prev}.`));
      }, 500);
    } else {
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
      setDots(".");
    }
    return () => {
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
    };
  }, [searching]);

  const handleFindStranger = async () => {
    if (!actor || !userId) return;
    setSearching(true);

    // Initial join
    try {
      const result = await actor.joinQueue(userId);
      if (result.__kind__ === "ok") {
        if (result.ok.status === "matched") {
          setSearching(false);
          navigate({
            to: "/chat/$sessionId",
            params: { sessionId: result.ok.sessionId },
          });
          return;
        }
      } else {
        toast.error(result.err || "Failed to join queue.");
        setSearching(false);
        return;
      }
    } catch {
      toast.error("Connection error. Please try again.");
      setSearching(false);
      return;
    }

    // Poll every 2 seconds
    intervalRef.current = setInterval(async () => {
      if (!actor) return;
      try {
        const result = await actor.joinQueue(userId);
        if (result.__kind__ === "ok" && result.ok.status === "matched") {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setSearching(false);
          navigate({
            to: "/chat/$sessionId",
            params: { sessionId: result.ok.sessionId },
          });
        }
      } catch {
        // Silently continue polling
      }
    }, 2000);
  };

  const handleStopSearching = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setSearching(false);
    if (actor && userId) {
      try {
        await actor.leaveQueue(userId);
      } catch {
        // Ignore errors when leaving queue
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
    };
  }, []);

  const handleLogout = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    localStorage.removeItem("anonchat_userId");
    localStorage.removeItem("anonchat_profile");
    navigate({ to: "/setup" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Grid background */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(oklch(0.324 0.027 261.6 / 0.08) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.324 0.027 261.6 / 0.08) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      {/* Nav */}
      <header
        className="relative z-10 border-b"
        style={{ borderColor: "oklch(0.324 0.027 261.6 / 0.4)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg anon-cta-btn flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              <span
                className="font-bold font-display text-lg"
                style={{ color: "oklch(0.945 0.01 261.8)" }}
              >
                AnonChat
              </span>
            </div>

            {/* Nav links */}
            <nav className="hidden md:flex items-center gap-1">
              <span
                className="px-4 py-1.5 rounded-full text-sm font-medium"
                style={{
                  background: "oklch(0.562 0.25 282.5 / 0.15)",
                  border: "1px solid oklch(0.562 0.25 282.5 / 0.3)",
                  color: "oklch(0.945 0.01 261.8)",
                }}
              >
                Start Chat
              </span>
            </nav>

            {/* User area */}
            <div className="flex items-center gap-3">
              <div
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs"
                style={{
                  background: "oklch(0.242 0.017 259.8)",
                  border: "1px solid oklch(0.324 0.027 261.6)",
                  color: "oklch(0.755 0.023 259.2)",
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: "oklch(0.801 0.194 151.2)" }}
                />
                <span className="capitalize">{profile.gender}</span>
                <span>·</span>
                <span>{profile.age} yrs</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                style={{
                  background: "oklch(0.288 0.024 261.1)",
                  border: "1px solid oklch(0.324 0.027 261.6)",
                }}
                title="Logout"
                data-ocid="nav.logout.button"
              >
                <LogOut
                  className="w-3.5 h-3.5"
                  style={{ color: "oklch(0.624 0.024 259.2)" }}
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: Hero */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              {/* Badge */}
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6"
                style={{
                  background: "oklch(0.562 0.25 282.5 / 0.12)",
                  border: "1px solid oklch(0.562 0.25 282.5 / 0.25)",
                  color: "oklch(0.755 0.023 259.2)",
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: "oklch(0.801 0.194 151.2)" }}
                />
                Anonymous Chat Platform
              </div>

              <h1
                className="font-display font-black leading-tight mb-4"
                style={{
                  fontSize: "clamp(2.5rem, 5vw, 3.75rem)",
                  lineHeight: "1.05",
                  color: "oklch(0.945 0.01 261.8)",
                }}
              >
                Chat with
                <br />
                <span
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.562 0.25 282.5), oklch(0.627 0.2 266.1))",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  Strangers
                </span>
                <br />
                Anonymously
              </h1>

              <p
                className="text-base mb-8 max-w-md"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                Connect with random people from around the world for real,
                unfiltered conversations. No accounts. No traces. Just pure
                human connection.
              </p>

              {/* CTA Button */}
              <AnimatePresence mode="wait">
                {!searching ? (
                  <motion.button
                    key="find"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    type="button"
                    onClick={handleFindStranger}
                    disabled={!actor}
                    className="anon-cta-btn inline-flex flex-col items-center justify-center px-10 py-4 rounded-2xl text-white font-bold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    data-ocid="home.find_stranger.primary_button"
                    style={{ minWidth: "220px" }}
                  >
                    <span className="text-sm uppercase tracking-widest font-display">
                      FIND STRANGER
                    </span>
                    <span
                      className="flex items-center gap-1.5 text-xs font-normal mt-1"
                      style={{ color: "oklch(0.945 0.01 261.8 / 0.8)" }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ background: "oklch(0.801 0.194 151.2)" }}
                      />
                      Anonymous Chat
                    </span>
                  </motion.button>
                ) : (
                  <motion.div
                    key="searching"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-col sm:flex-row gap-3"
                  >
                    <div
                      className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl searching-pulse"
                      style={{
                        background: "oklch(0.242 0.017 259.8)",
                        border: "1px solid oklch(0.562 0.25 282.5 / 0.4)",
                      }}
                      data-ocid="home.searching.loading_state"
                    >
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          background: "oklch(0.562 0.25 282.5)",
                          boxShadow: "0 0 8px oklch(0.562 0.25 282.5)",
                        }}
                      />
                      <span
                        className="font-medium"
                        style={{ color: "oklch(0.945 0.01 261.8)" }}
                      >
                        Searching{dots}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleStopSearching}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-medium transition-colors"
                      style={{
                        background: "oklch(0.288 0.024 261.1)",
                        border: "1px solid oklch(0.324 0.027 261.6)",
                        color: "oklch(0.755 0.023 259.2)",
                      }}
                      data-ocid="home.stop_searching.secondary_button"
                    >
                      <X className="w-4 h-4" />
                      Stop
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Feature pills */}
              <div className="flex flex-wrap gap-2 mt-8">
                {[
                  { icon: Shield, label: "Safe & Private" },
                  { icon: Zap, label: "Instant Match" },
                  { icon: Globe, label: "Global Users" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
                    style={{
                      background: "oklch(0.242 0.017 259.8)",
                      border: "1px solid oklch(0.324 0.027 261.6)",
                      color: "oklch(0.624 0.024 259.2)",
                    }}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: Preview cards */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="relative hidden lg:block"
            >
              {/* Decorative glow */}
              <div
                className="absolute inset-0 rounded-3xl blur-3xl"
                style={{
                  background: "oklch(0.562 0.25 282.5 / 0.08)",
                  transform: "scale(0.9)",
                }}
              />

              <div className="relative space-y-3">
                {/* Profile card preview */}
                <div
                  className="glass-card rounded-2xl p-5"
                  style={{
                    boxShadow:
                      "0 0 40px oklch(0.562 0.25 282.5 / 0.1), 0 20px 40px oklch(0 0 0 / 0.4)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-4">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: "oklch(0.562 0.25 282.5)" }}
                    />
                    <span
                      className="text-sm font-semibold"
                      style={{ color: "oklch(0.945 0.01 261.8)" }}
                    >
                      Quick Profile Setup
                    </span>
                  </div>
                  <div className="flex gap-2 mb-3">
                    <div
                      className="flex-1 h-9 rounded-lg"
                      style={{
                        background: "oklch(0.562 0.25 282.5 / 0.2)",
                        border: "1px solid oklch(0.562 0.25 282.5 / 0.4)",
                      }}
                    />
                    <div
                      className="flex-1 h-9 rounded-lg"
                      style={{
                        background: "oklch(0.288 0.024 261.1)",
                        border: "1px solid oklch(0.324 0.027 261.6)",
                      }}
                    />
                  </div>
                  <div
                    className="h-9 rounded-lg"
                    style={{
                      background: "oklch(0.288 0.024 261.1)",
                      border: "1px solid oklch(0.324 0.027 261.6)",
                    }}
                  />
                </div>

                {/* User card preview */}
                <div className="glass-card rounded-2xl p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{
                        background:
                          "linear-gradient(135deg, oklch(0.562 0.25 282.5), oklch(0.627 0.2 266.1))",
                        color: "white",
                      }}
                    >
                      U
                    </div>
                    <div>
                      <div
                        className="text-sm font-semibold"
                        style={{ color: "oklch(0.945 0.01 261.8)" }}
                      >
                        User#12903
                      </div>
                      <div
                        className="flex items-center gap-1 text-xs"
                        style={{ color: "oklch(0.801 0.194 151.2)" }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: "oklch(0.801 0.194 151.2)" }}
                        />
                        Online
                      </div>
                    </div>
                    <div
                      className="ml-auto text-xs"
                      style={{ color: "oklch(0.624 0.024 259.2)" }}
                    >
                      Just now
                    </div>
                  </div>
                </div>

                {/* Chat preview */}
                <div
                  className="glass-card rounded-2xl overflow-hidden"
                  style={{
                    boxShadow:
                      "0 0 40px oklch(0.562 0.25 282.5 / 0.1), 0 20px 40px oklch(0 0 0 / 0.4)",
                  }}
                >
                  {/* Chat header */}
                  <div
                    className="flex items-center gap-3 px-4 py-3 border-b"
                    style={{ borderColor: "oklch(0.324 0.027 261.6 / 0.4)" }}
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        background:
                          "linear-gradient(135deg, oklch(0.562 0.25 282.5), oklch(0.627 0.2 266.1))",
                        color: "white",
                      }}
                    >
                      S
                    </div>
                    <div>
                      <div
                        className="text-xs font-medium"
                        style={{ color: "oklch(0.945 0.01 261.8)" }}
                      >
                        Stranger
                      </div>
                      <div
                        className="text-xs"
                        style={{ color: "oklch(0.801 0.194 151.2)" }}
                      >
                        Connected
                      </div>
                    </div>
                    <div className="ml-auto flex gap-1">
                      {COLORS_PREVIEW.map((c) => (
                        <div
                          key={c}
                          className="w-5 h-5 rounded-full"
                          style={{
                            background: `${c} / 0.2`,
                            border: `1px solid ${c}`,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="p-3 space-y-2">
                    <div className="flex justify-start">
                      <div
                        className="bubble-other px-3 py-2 rounded-2xl rounded-tl-sm text-xs max-w-xs"
                        style={{ color: "oklch(0.945 0.01 261.8)" }}
                      >
                        Hey there! How's it going?
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <div
                        className="bubble-me px-3 py-2 rounded-2xl rounded-tr-sm text-xs max-w-xs"
                        style={{ color: "oklch(0.945 0.01 261.8)" }}
                      >
                        Pretty good! Love this app 😊
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <div
                        className="bubble-other px-3 py-2 rounded-2xl rounded-tl-sm text-xs max-w-xs"
                        style={{ color: "oklch(0.945 0.01 261.8)" }}
                      >
                        Same! The anonymity makes it so much easier.
                      </div>
                    </div>
                  </div>

                  {/* Input */}
                  <div className="px-3 pb-3">
                    <div
                      className="flex items-center gap-2 px-3 py-2 rounded-xl"
                      style={{
                        background: "oklch(0.288 0.024 261.1)",
                        border: "1px solid oklch(0.324 0.027 261.6)",
                      }}
                    >
                      <span
                        className="flex-1 text-xs"
                        style={{ color: "oklch(0.624 0.024 259.2)" }}
                      >
                        Type a message...
                      </span>
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center"
                        style={{
                          background:
                            "linear-gradient(135deg, oklch(0.562 0.25 282.5), oklch(0.627 0.2 266.1))",
                        }}
                      >
                        <span className="text-white text-xs">→</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Safety tips section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="border-t"
          style={{ borderColor: "oklch(0.324 0.027 261.6 / 0.3)" }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex items-center gap-2 mb-4">
              <Shield
                className="w-4 h-4"
                style={{ color: "oklch(0.562 0.25 282.5)" }}
              />
              <span
                className="text-sm font-semibold"
                style={{ color: "oklch(0.945 0.01 261.8)" }}
              >
                Safety Tips
              </span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SAFETY_TIPS.map((tip, i) => (
                <div
                  key={tip}
                  className="p-3 rounded-xl text-xs"
                  style={{
                    background: "oklch(0.242 0.017 259.8)",
                    border: "1px solid oklch(0.324 0.027 261.6 / 0.5)",
                    color: "oklch(0.624 0.024 259.2)",
                  }}
                >
                  <span
                    className="font-bold"
                    style={{ color: "oklch(0.562 0.25 282.5)" }}
                  >
                    {i + 1}.{" "}
                  </span>
                  {tip}
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer
        className="border-t"
        style={{ borderColor: "oklch(0.324 0.027 261.6 / 0.3)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg anon-cta-btn flex items-center justify-center">
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                </div>
                <span
                  className="font-bold font-display"
                  style={{ color: "oklch(0.945 0.01 261.8)" }}
                >
                  AnonChat
                </span>
              </div>
              <p
                className="text-xs"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                Anonymous random chat on the Internet Computer.
              </p>
            </div>

            {/* Links */}
            <div>
              <h4
                className="text-xs font-semibold uppercase tracking-widest mb-3"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                Links
              </h4>
              <div className="space-y-2">
                {["Start Chat", "Privacy Policy", "Terms of Service"].map(
                  (l) => (
                    <div
                      key={l}
                      className="text-xs"
                      style={{ color: "oklch(0.624 0.024 259.2)" }}
                    >
                      {l}
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Social */}
            <div>
              <h4
                className="text-xs font-semibold uppercase tracking-widest mb-3"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                Built On
              </h4>
              <div className="flex items-center gap-2">
                <div
                  className="px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{
                    background: "oklch(0.562 0.25 282.5 / 0.1)",
                    border: "1px solid oklch(0.562 0.25 282.5 / 0.2)",
                    color: "oklch(0.755 0.023 259.2)",
                  }}
                >
                  Internet Computer
                </div>
              </div>
            </div>
          </div>

          <div
            className="mt-6 pt-4 border-t flex flex-col sm:flex-row justify-between items-center gap-2"
            style={{ borderColor: "oklch(0.324 0.027 261.6 / 0.3)" }}
          >
            <p
              className="text-xs"
              style={{ color: "oklch(0.624 0.024 259.2)" }}
            >
              © {new Date().getFullYear()} AnonChat. All rights reserved.
            </p>
            <p
              className="text-xs"
              style={{ color: "oklch(0.624 0.024 259.2)" }}
            >
              Built with ❤️ using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
                style={{ color: "oklch(0.755 0.023 259.2)" }}
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
