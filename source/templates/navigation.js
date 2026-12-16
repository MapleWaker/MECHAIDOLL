// Keep navigation history separate for each deployed hangar and independent of paint saves.
export const recentMachineKey = url => 'mechaidoll.recent.' + new URL('./', url).pathname
