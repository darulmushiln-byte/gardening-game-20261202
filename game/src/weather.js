// Sunpatch Garden — weather and the seasons' look. The forecast is
// drawn as a chip in the header; the season palette is what render.js
// asks for when it paints the sky, the grass and the soil.

export const WEATHER_LABEL = {
  sunny: 'Sunny',
  rain: 'Rain',
  breeze: 'Breezy',
  heatwave: 'Heatwave',
};

export const WEATHER_ICON = {
  sunny: '☀',
  rain: '☂',
  breeze: '≋',
  heatwave: '♨',
};

export const SEASON_PALETTE = {
  Spring: { sky: '#bfe8c9', grass: '#8fce7a', soil: '#6b4a2f', soilWet: '#4e3421', accent: '#ff8fb3', leaf: '#5da24a' },
  Summer: { sky: '#ffe9a8', grass: '#79c25e', soil: '#7a5233', soilWet: '#54371f', accent: '#ffcf3f', leaf: '#3f9142' },
  Autumn: { sky: '#ffd9b0', grass: '#c9a24a', soil: '#6e4526', soilWet: '#4c2f1a', accent: '#ff7a3c', leaf: '#c07a2e' },
  Winter: { sky: '#dfeef7', grass: '#a8c8a0', soil: '#5d4030', soilWet: '#453022', accent: '#7ec8f0', leaf: '#7ba05b' },
};
