// What the website links to and counts. Whatever is empty is left out of the page or says "soon", so nothing on it leads nowhere. After a change: npm run build
export const LINKS = {
    instagram: 'https://www.instagram.com/rohan_hirekerur/', // the full address of the profile
    youtube: 'https://www.youtube.com/@youthful96', // the full address of the channel
    teaser: '', // a teaser on YouTube. Empty for the first one: it plays on the page, because its numbers are from Instagram
    support: '', // the page where somebody can pay for a cutting chai (#105)
    code: 'https://github.com/Rohan-Hirekerur/Pune-Underground',
  },
  // Only what is true and can be shown: the numbers of the teaser on Instagram as the user reported them in the evening of 28 December 2026. null: not known, not shown.
  // Live numbers later: call show(n) of src/site/count.js for the figure, and it rolls on from where it stands
  TEASER = { views: 101466, likes: 5577, comments: null },
  // The music videos (#114): file name of the song -> what stands behind v= in the address on YouTube. The songs are on the page as soon as one of them is here
  VIDEOS = {
    'one-to-four': 'U1d1HO0EAxQ',
    'dipper-maar': '0cse_gr8Q6E',
    'awaaz-yetoy-ka': '',
    'parkingcha-powada': '',
    katta: '',
  };
