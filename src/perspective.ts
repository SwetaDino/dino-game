// Looks into the distance: far things are small and close to the horizon

// Ground contact of the player in both over-the-shoulder views.
export const PLAYER_FEET = 880;

export const HORIZON = 430;
// Where the feet of something right in front of you are
const NEAR_FEET = HORIZON + 560;
// Size of a sausage right in front of you
export const NEAR_SCALE = 1.25;

export const closeness = (distance: number): number => 1 / distance;

export const feetAt = (distance: number): number => HORIZON + (NEAR_FEET - HORIZON) * closeness(distance);

// Things that are closer are drawn on top, always below the interface
export const depthAt = (distance: number): number => 1 + closeness(distance) * 5;
