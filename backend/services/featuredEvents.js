const Event = require("../models/Event");
const Booking = require("../models/Booking");

// Editable local listings help a new installation explore each event category.
// Replace them with events published by verified organizers before launch.
const featuredEvents = [
    { title: "Colombo Indie Music Night", category: "Music", eventType: "In person", price: 2500, location: "Nelum Pokuna, Colombo", daysAhead: 9, capacity: 240, image: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=85", description: "An intimate evening of live performances from emerging Sri Lankan indie artists." },
    { title: "Sunset Acoustic Sessions", category: "Music", eventType: "In person", price: 1500, location: "Galle Face Green, Colombo", daysAhead: 23, capacity: 180, image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85", description: "Enjoy acoustic performances beside the ocean with local food and an open-air stage." },
    { title: "Future Makers Technology Summit", category: "Technology", eventType: "Hybrid", price: 5000, location: "Cinnamon Grand, Colombo", daysAhead: 13, capacity: 400, image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1200&q=85", description: "A technology summit covering applied AI, product development, and conversations with local founders." },
    { title: "Build with AI Workshop", category: "Technology", eventType: "Online", price: 1200, location: "Online · Zoom", daysAhead: 29, capacity: 300, image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85", description: "A practical workshop on current AI tools, hands-on workflows, and responsible use." },
    { title: "Colombo City Run", category: "Sports", eventType: "In person", price: 1800, location: "Independence Square, Colombo", daysAhead: 6, capacity: 600, image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=85", description: "Choose your distance and pace, then finish with music and refreshments in the city." },
    { title: "Five-a-Side Football Cup", category: "Sports", eventType: "In person", price: 750, location: "Racecourse Sports Complex, Colombo", daysAhead: 20, capacity: 160, image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=85", description: "Local teams compete in group play followed by a knockout final." },
    { title: "Small Business Growth Forum", category: "Business", eventType: "Hybrid", price: 3500, location: "Shangri-La, Colombo", daysAhead: 17, capacity: 220, image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=85", description: "Business owners share practical approaches to branding, customer growth, and resilient teams." },
    { title: "Creative Founders Meetup", category: "Business", eventType: "In person", price: 1000, location: "Hatch Works, Colombo", daysAhead: 34, capacity: 100, image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85", description: "A relaxed evening of short talks, useful introductions, and founder networking." },
    { title: "Design Thinking Masterclass", category: "Education", eventType: "Online", price: 2200, location: "Online · Google Meet", daysAhead: 11, capacity: 120, image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=85", description: "Practice a design-thinking process through guided exercises and a collaborative challenge." },
    { title: "Study Skills for Success", category: "Education", eventType: "In person", price: 500, location: "Public Library, Kandy", daysAhead: 26, capacity: 90, image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=85", description: "A student session on planning, focus, note-taking, and effective exam preparation." },
    { title: "Lanterns Live Festival", category: "Entertainment", eventType: "In person", price: 4000, location: "Viharamahadevi Park, Colombo", daysAhead: 15, capacity: 700, image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85", description: "An open-air evening with live performances, food stalls, and a festival stage." },
    { title: "Movies Under the Stars", category: "Entertainment", eventType: "In person", price: 1200, location: "Mount Lavinia Beach", daysAhead: 31, capacity: 250, image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=85", description: "An outdoor film night with snacks, seaside views, and a relaxed community atmosphere." },
    { title: "Colombo Makers Market", category: "Other", eventType: "In person", price: 0, location: "Arcade Independence, Colombo", daysAhead: 8, capacity: 350, image: "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1200&q=85", description: "Meet independent makers and browse locally crafted goods at this community market." },
    { title: "Island Flavours Food Fair", category: "Other", eventType: "Hybrid", price: 900, location: "Dutch Hospital, Colombo", daysAhead: 38, capacity: 300, image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1200&q=85", description: "A food fair celebrating island flavours, local cooks, and small-batch producers." },
    { title: "Web Development Foundations", category: "Technology", eventType: "Online", price: 0, location: "Online · freeCodeCamp", daysAhead: -45, capacity: 300, image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85", description: "A web development lesson published by freeCodeCamp. This public video is featured here for learning; it is not an EventHub-hosted event recording.", onlineDetails: { recordingUrl: "https://www.youtube.com/watch?v=a_iQb1lnAEQ", recordingSource: "freeCodeCamp · YouTube", recordingAccess: "public", minimumAttendanceMinutes: 1 } },
    { title: "Design Thinking: A Practical Introduction", category: "Education", eventType: "Online", price: 0, location: "Online · Stanford Online", daysAhead: -75, capacity: 180, image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=85", description: "A design-thinking session published by Stanford Online. This public video is featured here for learning; it is not an EventHub-hosted event recording.", onlineDetails: { recordingUrl: "https://www.youtube.com/watch?v=WLuiZUQZ2Hs", recordingSource: "Stanford Online · YouTube", recordingAccess: "public", minimumAttendanceMinutes: 1 } },
    { title: "Dua Lipa · Tiny Desk (Home) Concert", category: "Music", eventType: "Online", price: 0, location: "Online · NPR Music", daysAhead: -110, capacity: 240, image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85", description: "A Tiny Desk (Home) performance published by NPR Music. This public video is featured here for viewing; it is not an EventHub-hosted event recording.", onlineDetails: { recordingUrl: "https://www.youtube.com/watch?v=y38qQRg3UDI", recordingSource: "NPR Music · YouTube", recordingAccess: "public", minimumAttendanceMinutes: 1 } },
];

async function seedFeaturedEvents({ insertMissing = false } = {}) {
    // Convert records created by earlier versions without deleting event or booking data.
    await Event.collection.updateMany({ isDemo: true }, { $set: { isFeatured: true }, $unset: { isDemo: "" } });

    let added = 0;
    for (const featured of featuredEvents) {
        const existing = await Event.findOne(featured.onlineDetails?.recordingUrl
            ? { isFeatured: true, "onlineDetails.recordingUrl": featured.onlineDetails.recordingUrl }
            : { isFeatured: true, title: featured.title });
        const { daysAhead, ...eventData } = featured;
        const currentTiers = new Map((existing?.ticketTypes || []).map((tier) => [tier.name, Number(tier.sold || 0)]));
        const totalSold = [...currentTiers.values()].reduce((sum, sold) => sum + sold, 0);
        const remaining = Math.max(0, featured.capacity - totalSold);
        const standardExtra = Math.floor(remaining * 0.6);
        const vipExtra = Math.floor(remaining * 0.2);
        const ticketTypes = [
            { name: "Standard", price: Number(featured.price), capacity: Number(currentTiers.get("Standard") || 0) + standardExtra, sold: Number(currentTiers.get("Standard") || 0) },
            { name: "VIP", price: Number(featured.price) * 2, capacity: Number(currentTiers.get("VIP") || 0) + vipExtra, sold: Number(currentTiers.get("VIP") || 0) },
            { name: "Early Bird", price: Math.round(Number(featured.price) * 0.8), capacity: Number(currentTiers.get("Early Bird") || 0) + remaining - standardExtra - vipExtra, sold: Number(currentTiers.get("Early Bird") || 0) }
        ];
        if (existing) {
            existing.title = featured.title;
            existing.description = featured.description;
            existing.category = featured.category;
            existing.eventType = featured.eventType;
            existing.image = featured.image;
            existing.location = featured.location;
            existing.isFeatured = true;
            if (featured.onlineDetails) existing.onlineDetails = featured.onlineDetails;
            existing.price = Math.min(...ticketTypes.filter((tier) => tier.capacity > 0).map((tier) => tier.price));
            existing.capacity = ticketTypes.reduce((sum, tier) => sum + tier.capacity, 0);
            existing.ticketTypes = ticketTypes;
            await existing.save();
            continue;
        }
        if (!insertMissing) continue;
        const date = new Date();
        date.setDate(date.getDate() + daysAhead);
        date.setHours(18, 0, 0, 0);
        const price = Math.min(...ticketTypes.filter((tier) => tier.capacity > 0).map((tier) => tier.price));
        await Event.create({ ...eventData, price, ticketTypes, date, isFeatured: true, ticketsSold: 0, organizer: null });
        added += 1;
    }

    for (const featured of featuredEvents.filter((event) => event.onlineDetails?.recordingUrl)) {
        const duplicates = await Event.find({ isFeatured: true, "onlineDetails.recordingUrl": featured.onlineDetails.recordingUrl }).sort({ createdAt: 1, _id: 1 }).select("_id");
        for (const duplicate of duplicates.slice(1)) {
            const hasBookings = await Booking.exists({ event: duplicate._id });
            if (!hasBookings) await Event.deleteOne({ _id: duplicate._id, isFeatured: true });
        }
    }
    if (added) console.log(`Added ${added} featured event listings`);
}

module.exports = { seedFeaturedEvents };
