export var TEAM_ID_TO_NAME = {};
export var TEAM_COLORS = {};
export const GRAY_COLOR = '#999';

export function setTeamId(home, away) {
    TEAM_ID_TO_NAME = {
        [home.team_id]: home.name,
        [away.team_id]: home.name
    }

    TEAM_COLORS = {
        [home.team_id]: '#291fb4ff',
        [away.team_id]: '#a2d310ff',
    }
}
