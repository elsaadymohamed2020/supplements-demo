/** open the floating coach from anywhere on the site and ask it something */
export const askCoach = (question: string) => window.dispatchEvent(new CustomEvent<string>('ask-coach', { detail: question }));
