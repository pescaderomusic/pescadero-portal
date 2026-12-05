// Testimonials featured on the homepage. Only add reviews where the client
// ticked "can share my review on the website and social media"
// (reviews.use_for_advertising = true). Names are first name + last initial.
export type Testimonial = { quote: string; name: string; rating: number }

// Order: most energetic first.
export const FEATURED_TESTIMONIALS: Testimonial[] = [
  {
    quote:
      'Garrett is the BEST! He made the night run so smoothly, and made sure to keep everything on time! Music was amazing, transitions, lights, set up 10/10. Seriously incredible, thank you Garrett for eating up as the DJ 💅💅',
    name: 'Rylee W.',
    rating: 5,
  },
  {
    quote:
      'DJ Garrett could not have been better! He matched the vibe we were going for perfectly. Everyone said our wedding was the funnest wedding they had been to and we owe it all to DJ Garrett!!',
    name: 'Meredith K.',
    rating: 5,
  },
  {
    quote:
      'Garrett was professional and very accommodating to our requests! He made our event flow well and provided the needed lift and atmosphere! The music was great and he bolstered the vibe in our event expertly! Highly recommend!',
    name: 'Todd W.',
    rating: 5,
  },
  // Rating-only review from a client who didn't opt in to sharing, so no name.
  { quote: '', name: 'Verified client', rating: 5 },
]
