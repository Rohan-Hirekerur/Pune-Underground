// What the website links to and counts. Whatever is empty is left out of the page or says "soon", so nothing on it leads nowhere. After a change: npm run build
export const LINKS = {
    instagram: '', // the full address of the profile
    youtube: '', // the full address of the channel
    teaser: '', // the teaser on YouTube. While it is empty, the teaser plays on the page
    support: '', // the page where somebody can pay for a cutting chai (#105)
    code: 'https://github.com/Rohan-Hirekerur/Pune-Underground',
  },
  // Only what is true and can be shown: the numbers of the teaser on Instagram as the user reported them on 28 December 2026. null: not known, not shown.
  // Live numbers later: call show(n) of src/site/count.js for the figure, and it rolls on from where it stands
  TEASER = { views: 85748, likes: 4588, comments: null },
  // The lyric videos (#114): file name of the song -> what stands behind v= in the address on YouTube
  VIDEOS = { 'one-to-four': '', 'dipper-maar': '', 'awaaz-yetoy-ka': '', 'parkingcha-powada': '', katta: '' };
