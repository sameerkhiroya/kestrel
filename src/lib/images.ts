import exterior1 from "@/assets/exterior-1.jpg.asset.json";
import exterior2 from "@/assets/exterior-2.jpg.asset.json";
import exterior3 from "@/assets/exterior-3.jpg.asset.json";
import exterior4 from "@/assets/exterior-4.jpg.asset.json";
import lobby from "@/assets/lobby.jpg.asset.json";
import meeting from "@/assets/meeting.jpg.asset.json";
import room1 from "@/assets/room-1.jpg.asset.json";
import room2 from "@/assets/room-2.jpg.asset.json";

import type { Hotel } from "./data/types";
import { hostedImageURL } from "./hosting";

const EXTERIORS = [exterior1, exterior3, exterior2, exterior4].map(hostedImageURL);
const ROOM1 = hostedImageURL(room1);
const ROOM2 = hostedImageURL(room2);
const LOBBY = hostedImageURL(lobby);
const MEETING = hostedImageURL(meeting);

export interface HotelImage {
  src: string;
  alt: string;
  flip: boolean;
}

export function hotelCover(hotel: Hotel): HotelImage {
  return {
    src: EXTERIORS[hotel.art % EXTERIORS.length] ?? hostedImageURL(exterior1),
    alt: `Illustration of ${hotel.name}`,
    flip: Math.floor(hotel.art / EXTERIORS.length) % 2 === 1,
  };
}

export function hotelGallery(hotel: Hotel): HotelImage[] {
  const flip = hotel.art % 2 === 1;
  return [
    hotelCover(hotel),
    { src: hotel.art % 2 === 0 ? ROOM1 : ROOM2, alt: `A room at ${hotel.name}`, flip },
    { src: LOBBY, alt: `The lobby at ${hotel.name}`, flip: !flip },
    hotel.meetingRooms
      ? { src: MEETING, alt: `A meeting room at ${hotel.name}`, flip }
      : {
          src: hotel.art % 2 === 0 ? ROOM2 : ROOM1,
          alt: `A suite at ${hotel.name}`,
          flip: !flip,
        },
  ];
}

export function roomImage(hotel: Hotel, roomIndex: number): HotelImage {
  return {
    src: (roomIndex + hotel.art) % 2 === 0 ? ROOM1 : ROOM2,
    alt: `Room at ${hotel.name}`,
    flip: roomIndex === 1,
  };
}
