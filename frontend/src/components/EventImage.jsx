import { useEffect, useState } from "react";
import { BriefcaseBusiness, Cpu, Dumbbell, GraduationCap, Music2, Palette, PartyPopper, Sparkles } from "lucide-react";

const categoryIcons = {
    music: Music2,
    technology: Cpu,
    sports: Dumbbell,
    business: BriefcaseBusiness,
    education: GraduationCap,
    entertainment: PartyPopper,
    other: Palette,
};

function EventImage({ src, alt = "", category = "", className = "" }) {
    const [failed, setFailed] = useState(!src);

    useEffect(() => setFailed(!src), [src]);

    if (!failed && src) {
        return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
    }

    const slug = String(category || "other").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const Icon = categoryIcons[String(category).toLowerCase()] || Sparkles;
    return <div className={`event-image-fallback event-image-fallback-${slug} ${className}`} role="img" aria-label={alt || `${category || "Event"} artwork`}>
        <span className="event-image-fallback-orb one" />
        <span className="event-image-fallback-orb two" />
        <span className="event-image-fallback-content"><Icon size={30} strokeWidth={1.5} /><small>EVENTHUB · {category || "EXPERIENCES"}</small></span>
    </div>;
}

export default EventImage;
