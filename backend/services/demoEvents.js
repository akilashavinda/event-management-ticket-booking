const Event = require("../models/Event");

const sampleEvents = [
    { title: "Colombo Indie Music Night", category: "Music", eventType: "In person", price: 2500, location: "Nelum Pokuna, Colombo", daysAhead: 9, capacity: 240, image: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=85", description: "A sample live music night featuring rising Sri Lankan indie artists, an intimate stage, and a lively crowd." },
    { title: "Sunset Acoustic Sessions", category: "Music", eventType: "In person", price: 1500, location: "Galle Face Green, Colombo", daysAhead: 23, capacity: 180, image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85", description: "Bring a friend and enjoy an easygoing evening of acoustic performances by the ocean." },
    { title: "Future Makers Tech Summit", category: "Technology", eventType: "Hybrid", price: 5000, location: "Cinnamon Grand, Colombo", daysAhead: 13, capacity: 400, image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1200&q=85", description: "A sample technology summit with product demos, practical AI sessions, and conversations with local founders." },
    { title: "Build with AI Workshop", category: "Technology", eventType: "Online", price: 1200, location: "Online · Zoom", daysAhead: 29, capacity: 300, image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85", description: "A hands-on online workshop introducing practical AI tools and responsible ways to use them." },
    { title: "Colombo City Run", category: "Sports", eventType: "In person", price: 1800, location: "Independence Square, Colombo", daysAhead: 6, capacity: 600, image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=85", description: "Choose a distance, run at your own pace, and finish with music and refreshments in the city." },
    { title: "Five-a-Side Football Cup", category: "Sports", eventType: "In person", price: 750, location: "Racecourse Sports Complex, Colombo", daysAhead: 20, capacity: 160, image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=85", description: "A friendly sample tournament for local teams, with group play and a knockout final." },
    { title: "Small Business Growth Forum", category: "Business", eventType: "Hybrid", price: 3500, location: "Shangri-La, Colombo", daysAhead: 17, capacity: 220, image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=85", description: "Local business owners share practical ideas on branding, customer growth, and building resilient teams." },
    { title: "Creative Founders Meetup", category: "Business", eventType: "In person", price: 1000, location: "Hatch Works, Colombo", daysAhead: 34, capacity: 100, image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85", description: "Meet other independent founders for short talks, useful introductions, and an open networking session." },
    { title: "Design Thinking Masterclass", category: "Education", eventType: "Online", price: 2200, location: "Online · Google Meet", daysAhead: 11, capacity: 120, image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=85", description: "Learn a practical design-thinking process through guided exercises and a small group challenge." },
    { title: "Study Skills for Success", category: "Education", eventType: "In person", price: 500, location: "Public Library, Kandy", daysAhead: 26, capacity: 90, image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=85", description: "A student-friendly session on planning, focus, note-taking, and preparing for exams with confidence." },
    { title: "Lanterns Live Festival", category: "Entertainment", eventType: "In person", price: 4000, location: "Viharamahadevi Park, Colombo", daysAhead: 15, capacity: 700, image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85", description: "A sample evening festival with live performances, food stalls, and a colourful open-air stage." },
    { title: "Movies Under the Stars", category: "Entertainment", eventType: "In person", price: 1200, location: "Mount Lavinia Beach", daysAhead: 31, capacity: 250, image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=85", description: "Settle in for a relaxed outdoor movie night with snacks, seaside views, and a community atmosphere." },
    { title: "Colombo Makers Market", category: "Other", eventType: "In person", price: 0, location: "Arcade Independence, Colombo", daysAhead: 8, capacity: 350, image: "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1200&q=85", description: "Browse handmade goods, meet independent makers, and enjoy a free sample community market." },
    { title: "Island Flavours Food Fair", category: "Other", eventType: "Hybrid", price: 900, location: "Dutch Hospital, Colombo", daysAhead: 38, capacity: 300, image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1200&q=85", description: "Explore a sample food fair celebrating island flavours, local cooks, and small-batch producers." },
];

async function seedDemoEvents() {
    let added = 0;
    for (const sample of sampleEvents) {
        const existing = await Event.findOne({ isDemo: true, title: { $in: [sample.title, `Demo: ${sample.title}`] } });
        const { daysAhead, ...eventData } = sample;
        const currentTiers = new Map((existing?.ticketTypes || []).map((tier) => [tier.name, Number(tier.sold || 0)]));
        const totalSold = [...currentTiers.values()].reduce((sum, sold) => sum + sold, 0);
        const remaining = Math.max(0, sample.capacity - totalSold);
        const standardExtra = Math.floor(remaining * 0.6);
        const vipExtra = Math.floor(remaining * 0.2);
        const ticketTypes = [
            { name: "Standard", price: Number(sample.price), capacity: Number(currentTiers.get("Standard") || 0) + standardExtra, sold: Number(currentTiers.get("Standard") || 0) },
            { name: "VIP", price: Number(sample.price) * 2, capacity: Number(currentTiers.get("VIP") || 0) + vipExtra, sold: Number(currentTiers.get("VIP") || 0) },
            { name: "Early Bird", price: Math.round(Number(sample.price) * 0.8), capacity: Number(currentTiers.get("Early Bird") || 0) + remaining - standardExtra - vipExtra, sold: Number(currentTiers.get("Early Bird") || 0) }
        ];
        if (existing) {
            existing.title = sample.title;
            existing.price = Math.min(...ticketTypes.filter((tier) => tier.capacity > 0).map((tier) => tier.price));
            existing.capacity = ticketTypes.reduce((sum, tier) => sum + tier.capacity, 0);
            existing.ticketTypes = ticketTypes;
            await existing.save();
            continue;
        }
        const date = new Date();
        date.setDate(date.getDate() + daysAhead);
        date.setHours(18, 0, 0, 0);
        const price = Math.min(...ticketTypes.filter((tier) => tier.capacity > 0).map((tier) => tier.price));
        await Event.create({ ...eventData, price, ticketTypes, date, isDemo: true, ticketsSold: 0, organizer: null });
        added += 1;
    }
    if (added) console.log(`Added ${added} sample events across all categories`);
}

module.exports = { seedDemoEvents };
