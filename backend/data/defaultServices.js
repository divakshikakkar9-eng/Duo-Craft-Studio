const catalogRows = [
    ["simple-ppt", "Simple PPT", "Design", "FileText", "Clean, clear slides built from your notes for short presentations.", 499, "1–2 days"],
    ["professional-ppt-design", "Professional PPT Design", "Design", "Blocks", "Polished slide layouts and visual hierarchy for a professional presentation.", 1499, "2–4 days"],
    ["images-text-ppt", "Images + Text PPT", "Design", "Image", "Slides that combine your supplied text and images in a balanced layout.", 999, "2–3 days"],
    ["animation-ppt", "Animation PPT", "Design", "Sparkles", "Animated transitions and motion elements tailored to your presentation.", 2499, "3–5 days"],
    ["business-presentation", "Business Presentation", "Design", "BarChart3", "Structured business decks for pitches, proposals, and company updates.", 1999, "2–5 days"],
    ["pdf-to-ppt", "PDF to PPT", "Operations", "FileText", "Convert an existing PDF into editable presentation slides.", 599, "1–3 days"],
    ["business-website-development", "Business Website Development", "Development", "Code2", "Responsive business websites with clear pages and contact calls to action.", 7999, "1–3 weeks"],
    ["portfolio-website", "Portfolio Website", "Development", "Layers", "A tailored portfolio to showcase your work, skills, and projects.", 4999, "1–2 weeks"],
    ["e-commerce-website", "E-commerce Website", "Development", "ShoppingBag", "Online storefront setup with product, cart, and checkout pages.", 14999, "2–5 weeks"],
    ["landing-page-development", "Landing Page Development", "Development", "Globe", "A focused landing page for a campaign, product, or service.", 3999, "1–2 weeks"],
    ["website-redesign", "Website Redesign", "Development", "Workflow", "Refresh your existing website layout, content structure, and mobile experience.", 4999, "1–3 weeks"],
    ["website-bug-fixing", "Website Bug Fixing", "Support", "LifeBuoy", "Troubleshoot and resolve website issues after reviewing the scope.", 799, "1–3 days"],
    ["domain-hosting-setup", "Domain & Hosting Setup", "Development", "Globe", "Connect a domain and configure hosting; provider fees are separate.", 999, "1–2 days"],
    ["wedding-invitation", "Wedding Invitation", "Design", "Sparkles", "Custom wedding invitation artwork for digital sharing or print.", 999, "2–4 days"],
    ["birthday-invitation", "Birthday Invitation", "Design", "Image", "Personalized birthday invitation design for sharing or print.", 499, "1–3 days"],
    ["digital-invitation-video", "Digital Invitation Video", "Design", "Workflow", "A short animated invitation video with your supplied event details.", 1499, "3–5 days"],
    ["engagement-invitation", "Engagement Invitation", "Design", "Sparkles", "Custom engagement invitation design based on your event style.", 799, "2–4 days"],
    ["event-posters", "Event Posters", "Design", "Megaphone", "Promotional event poster design for web or print.", 499, "1–3 days"],
    ["invitation-cards", "Invitation Cards", "Design", "FileText", "Personalized invitation card layouts for your celebration.", 499, "1–3 days"],
    ["logo-design", "Logo Design", "Design", "Layers", "A custom logo concept and final files based on your brand brief.", 999, "3–6 days"],
    ["business-cards", "Business Cards", "Design", "FileText", "Print-ready business card design using your supplied contact details.", 399, "1–3 days"],
    ["resume-cv", "Resume / CV", "Operations", "FileText", "A clean, readable resume layout built around your experience and details.", 499, "1–3 days"],
    ["cover-letter", "Cover Letter", "Operations", "FileText", "A tailored cover letter draft based on your background and target role.", 299, "1–2 days"],
    ["internship-report", "Internship Report", "Operations", "FileText", "Formatting and editing support for your supplied internship report content.", 999, "3–6 days"],
    ["project-report", "Project Report", "Operations", "FileText", "Formatting and layout support for your supplied project report content.", 1499, "3–7 days"],
    ["assignments", "Assignments", "Operations", "FileText", "Formatting and presentation support for client-provided assignment work.", 499, "1–3 days"],
    ["pdf-formatting", "PDF Formatting", "Operations", "FileText", "Improve PDF layout, consistency, and readability.", 299, "1–2 days"],
    ["certificate", "Certificate", "Design", "ShieldCheck", "A custom certificate layout for events, courses, or recognition.", 299, "1–2 days"]
];

const featuresByCategory = {
    Development: ["Scope and platform reviewed first", "Responsive delivery", "Testing and handover"],
    Design: ["Visual direction matched to your brief", "Revision scope agreed before work", "Digital-ready final files"],
    Operations: ["Client-provided content", "Formatting and clarity review", "Files returned in agreed format"],
    Support: ["Issue reviewed before work", "Fixes scoped with you", "Clear handover notes"]
};

export const defaultServices = catalogRows.map(
    ([slug, title, category, iconName, description, startingPrice, deliveryEstimate], index) => ({
        slug,
        title,
        iconName,
        category,
        description,
        detail: `${description} Final scope, turnaround, and quote are confirmed with you on WhatsApp before work begins.`,
        features: featuresByCategory[category],
        startingPrice,
        currency: "INR",
        deliveryEstimate,
        isFeatured: index < 6,
        order: index + 1
    })
);
