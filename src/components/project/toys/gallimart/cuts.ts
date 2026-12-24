/** Where each picture lies on its sheet: x, y, width, height, and the point that stands on the ground. */
export type Cut = [number, number, number, number, number, number];
type Cuts = Record<string, Cut>;

/** Pixels to a unit. A shop is a little over one unit wide. */
export const MARKET_UNIT = 120;
export const PEOPLE_UNIT = 170;

/** Shops with a 0 are shut. Homes with "lit" have their lamp on. */
export const MARKET: Record<"light" | "dark", Cuts> = {
  light: {fruit: [1, 1, 207, 148, 72, 89], fruit0: [1, 151, 207, 117, 72, 89], milk: [210, 1, 207, 147, 72, 89], milk0: [210, 151, 207, 117, 72, 89], bread: [628, 1, 207, 145, 72, 89], bread0: [419, 151, 207, 117, 72, 89], flowers: [419, 1, 207, 146, 72, 89], flowers0: [628, 151, 207, 117, 72, 89], books: [837, 1, 207, 145, 72, 89], books0: [837, 151, 207, 117, 72, 89], tools: [1046, 1, 207, 145, 72, 89], tools0: [1046, 151, 207, 117, 72, 89], home0: [1, 270, 186, 109, 59, 83], home0lit: [189, 270, 186, 109, 59, 83], home1: [377, 270, 174, 109, 53, 83], home1lit: [553, 270, 174, 109, 53, 83], home2: [729, 270, 198, 109, 65, 83], home2lit: [929, 270, 198, 109, 65, 83], tree: [1129, 270, 115, 80, 36, 69], bush: [1246, 270, 82, 57, 26, 49], parcel: [1330, 270, 62, 46, 20, 34]},
  dark: {fruit: [1, 1, 203, 148, 72, 89], fruit0: [1, 151, 203, 117, 72, 89], milk: [206, 1, 203, 147, 72, 89], milk0: [206, 151, 203, 117, 72, 89], bread: [616, 1, 203, 145, 72, 89], bread0: [411, 151, 203, 117, 72, 89], flowers: [411, 1, 203, 146, 72, 89], flowers0: [616, 151, 203, 117, 72, 89], books: [821, 1, 203, 145, 72, 89], books0: [821, 151, 203, 117, 72, 89], tools: [1026, 1, 203, 145, 72, 89], tools0: [1026, 151, 203, 117, 72, 89], home0: [1, 270, 180, 109, 59, 83], home0lit: [183, 270, 180, 109, 59, 83], home1: [365, 270, 167, 109, 53, 83], home1lit: [534, 270, 167, 109, 53, 83], home2: [703, 270, 191, 109, 65, 83], home2lit: [896, 270, 191, 109, 65, 83], tree: [1089, 270, 110, 81, 36, 69], bush: [1201, 270, 79, 57, 26, 49], parcel: [1282, 270, 60, 46, 20, 34]},
};
export const PEOPLE: Record<"light" | "dark", Cuts> = {
  light: {buyer: [193, 1, 170, 142, 46, 113], keeper: [1, 1, 190, 157, 46, 128], rider: [365, 1, 205, 123, 74, 118]},
  dark: {buyer: [182, 1, 160, 142, 46, 113], keeper: [1, 1, 179, 157, 46, 128], rider: [344, 1, 199, 123, 74, 118]},
};
