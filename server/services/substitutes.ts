// Ranking of substitute candidates. Pure logic: no SQL, no HTTP, so it is easy to read and test.
import type { NeighborShift, SubstituteCandidate } from "../repositories/shiftsRepository.js";

// Minimum time between two shifts to get from one site to another. Sites have no coordinates,
// so this is a simple fixed assumption; a real system could compute travel time from the addresses.
export const TRAVEL_BUFFER_MINUTES = 60;

// same-day = already works that day with enough time in between: one continuous working day
// free-day = no other shifts that day: fine, but an extra working day for the cleaner
// tight     = less than TRAVEL_BUFFER_MINUTES to/from a shift that day: may not make it in time
export type SubstituteFit = "same-day" | "free-day" | "tight";

export type RankedSubstitute = SubstituteCandidate & { fit: SubstituteFit };

const FIT_ORDER: Record<SubstituteFit, number> = { "same-day": 0, "free-day": 1, tight: 2 };

// Smallest gap to another shift on the same day, or null if there is none
function smallestSameDayGap(candidate: SubstituteCandidate): number | null {
    const gaps = [candidate.previousShift, candidate.nextShift]
        .filter((shift): shift is NeighborShift => shift !== null && shift.sameDay)
        .map((shift) => shift.gapMinutes);
    return gaps.length > 0 ? Math.min(...gaps) : null;
}

function fitOf(candidate: SubstituteCandidate): SubstituteFit {
    const gap = smallestSameDayGap(candidate);
    if (gap === null) return "free-day";
    return gap < TRAVEL_BUFFER_MINUTES ? "tight" : "same-day";
}

// Best first: same-day (smallest gap first), then free-day (by name), then tight (largest gap first)
export function rankSubstitutes(candidates: SubstituteCandidate[]): RankedSubstitute[] {
    return candidates
        .map((candidate) => ({ ...candidate, fit: fitOf(candidate) }))
        .sort((a, b) => {
            if (a.fit !== b.fit) return FIT_ORDER[a.fit] - FIT_ORDER[b.fit];
            const gapA = smallestSameDayGap(a) ?? 0;
            const gapB = smallestSameDayGap(b) ?? 0;
            if (a.fit === "same-day" && gapA !== gapB) return gapA - gapB;
            if (a.fit === "tight" && gapA !== gapB) return gapB - gapA;
            return a.name.localeCompare(b.name, "fi");
        });
}
