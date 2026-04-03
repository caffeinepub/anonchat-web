import { useNavigate } from "@tanstack/react-router";
import { Loader2, MessageCircle, Shield, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";

export default function ProfileSetupPage() {
  const navigate = useNavigate();
  const { actor } = useActor();
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [age, setAge] = useState("");
  const [loading, setLoading] = useState(false);
  const [ageError, setAgeError] = useState("");
  const [genderError, setGenderError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let valid = true;
    if (!gender) {
      setGenderError("Please select your gender");
      valid = false;
    } else {
      setGenderError("");
    }

    const ageNum = Number.parseInt(age, 10);
    if (!age || Number.isNaN(ageNum)) {
      setAgeError("Please enter your age");
      valid = false;
    } else if (ageNum < 18) {
      setAgeError("You must be 18 or older to use AnonChat");
      valid = false;
    } else if (ageNum > 120) {
      setAgeError("Please enter a valid age");
      valid = false;
    } else {
      setAgeError("");
    }

    if (!valid || !actor) return;

    setLoading(true);
    try {
      const result = await actor.registerUser(gender, BigInt(ageNum));
      if (result.__kind__ === "ok") {
        localStorage.setItem("anonchat_userId", result.ok);
        localStorage.setItem(
          "anonchat_profile",
          JSON.stringify({ gender, age: ageNum }),
        );
        toast.success("Profile created! Welcome to AnonChat.");
        navigate({ to: "/" });
      } else {
        toast.error(result.err || "Registration failed. Please try again.");
      }
    } catch {
      toast.error("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background grid effect */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(oklch(0.324 0.027 261.6 / 0.1) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.324 0.027 261.6 / 0.1) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      <div className="w-full max-w-md relative z-10">
        {/* Logo / Brand */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl anon-cta-btn flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <span
              className="text-2xl font-bold font-display"
              style={{ color: "oklch(0.945 0.01 261.8)" }}
            >
              AnonChat
            </span>
          </div>
          <p style={{ color: "oklch(0.624 0.024 259.2)" }} className="text-sm">
            Anonymous. Spontaneous. Real conversations.
          </p>
        </motion.div>

        {/* Setup Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="glass-card rounded-2xl p-6 shadow-2xl"
        >
          <div className="mb-6">
            <h2
              className="text-xl font-bold font-display mb-1"
              style={{ color: "oklch(0.945 0.01 261.8)" }}
            >
              Quick Profile Setup
            </h2>
            <p
              className="text-sm"
              style={{ color: "oklch(0.624 0.024 259.2)" }}
            >
              No personal info needed — just the basics.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Gender Selector */}
            <fieldset>
              <legend
                className="block text-sm font-medium mb-2"
                style={{ color: "oklch(0.755 0.023 259.2)" }}
              >
                Gender
              </legend>
              <div className="flex gap-2" data-ocid="profile.select">
                {(["male", "female"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGender(g);
                      setGenderError("");
                    }}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all duration-200 capitalize ${
                      gender === g ? "pill-active" : "pill-inactive"
                    }`}
                    data-ocid={`profile.${g}.radio`}
                  >
                    {g === "male" ? "♂ Male" : "♀ Female"}
                  </button>
                ))}
              </div>
              {genderError && (
                <p
                  className="text-xs mt-1.5"
                  style={{ color: "oklch(0.645 0.169 23.1)" }}
                  data-ocid="profile.gender.error_state"
                >
                  {genderError}
                </p>
              )}
            </fieldset>

            {/* Age Input */}
            <div>
              <label
                htmlFor="age-input"
                className="block text-sm font-medium mb-2"
                style={{ color: "oklch(0.755 0.023 259.2)" }}
              >
                Age
              </label>
              <input
                id="age-input"
                type="number"
                min="18"
                max="120"
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  setAgeError("");
                }}
                placeholder="Enter your age (18+)"
                className="w-full px-4 py-2.5 rounded-xl text-sm anon-input transition-all"
                data-ocid="profile.age.input"
              />
              {ageError && (
                <p
                  className="text-xs mt-1.5"
                  style={{ color: "oklch(0.645 0.169 23.1)" }}
                  data-ocid="profile.age.error_state"
                >
                  {ageError}
                </p>
              )}
            </div>

            {/* Legal notice */}
            <div
              className="flex gap-2 p-3 rounded-xl"
              style={{ background: "oklch(0.288 0.024 261.1 / 0.5)" }}
            >
              <Shield
                className="w-4 h-4 flex-shrink-0 mt-0.5"
                style={{ color: "oklch(0.562 0.25 282.5)" }}
              />
              <p
                className="text-xs"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                You must be{" "}
                <strong style={{ color: "oklch(0.945 0.01 261.8)" }}>
                  18 years or older
                </strong>{" "}
                to use AnonChat. By continuing, you agree to use this service
                responsibly.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !actor}
              className="w-full anon-cta-btn text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              data-ocid="profile.submit_button"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Profile...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Start Chatting</span>
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Features teaser */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="grid grid-cols-3 gap-3 mt-4"
        >
          {[
            { icon: "🔒", label: "Anonymous" },
            { icon: "⚡", label: "Instant Match" },
            { icon: "🛡️", label: "Safe Chat" },
          ].map((f) => (
            <div
              key={f.label}
              className="glass-card rounded-xl p-3 text-center"
            >
              <div className="text-lg mb-1">{f.icon}</div>
              <div
                className="text-xs"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                {f.label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
