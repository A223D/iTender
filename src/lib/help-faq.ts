/** Help page questions; also published as FAQPage structured data. */
export type Faq = { q: string; a: string };

export const CREATOR_FAQ: Faq[] = [
  { q: "Is Scout free for creators?", a: "Yes. Creating a profile, applying to campaigns and chatting with businesses is free, and Scout doesn't take a cut of what businesses pay you." },
  { q: "Do I need a minimum number of followers?", a: "No. You need at least one Instagram, TikTok or YouTube account. Businesses see your follower counts and decide who fits their campaign." },
  { q: "What do I need to set up my profile?", a: "A profile photo, your name and city, the languages you create in, at least one platform, a short bio, the brand categories you like, and at least two examples of your work." },
  { q: "How do I apply to a campaign?", a: "Open a campaign and tap “I'm interested”, then write a short pitch (10 to 300 characters) about why you're a good fit. You can follow your applications under Chats → Applied." },
  { q: "What happens when a business accepts me?", a: "A chat with the business opens, and you get an email. Agree the details there, create the content, then tap “Mark delivered”. Both sides then rate each other." },
  { q: "How do I get paid?", a: "Each campaign says what's offered: payment, a product or service, both, a commission, or terms to agree in chat. You and the business arrange payment directly; Scout doesn't process payments." },
  { q: "Can I pause new collaborations?", a: "Yes. Turn off “Available for collabs” on your profile, and businesses will see that you're not available right now." },
];

export const BUSINESS_FAQ: Faq[] = [
  { q: "How much does Scout cost?", a: "Scout is in early access. Creating an account is free; publishing a campaign currently needs an invite code, entered on the last step of the campaign form." },
  { q: "How do I find creators?", a: "Publish a campaign. Creators who are interested apply with a short pitch, and you review their profiles, platforms and past work before accepting anyone." },
  { q: "What can I offer creators?", a: "A cash fee, your product or service, both, a commission on sales, or terms you agree in chat. You choose when you create the campaign." },
  { q: "Where are the creators?", a: "Scout focuses on local collaborations in Canadian cities. You see each creator's city on their profile." },
  { q: "Will I get flooded with emails?", a: "No. New applicants are grouped into one email (at most one a day), and message emails only go out when a message has been unread for 15 minutes, once per chat until you open it." },
];

export const ACCOUNT_FAQ: Faq[] = [
  { q: "Can I have both a creator and a business account?", a: "Each email address is either a creator or a business. To use Scout both ways, use a different email for each." },
  { q: "How do I delete my account?", a: "Creators: Profile → Settings → Delete my account. Businesses: Profile → Delete my account. This removes your profile, campaigns or applications, and chats." },
];
