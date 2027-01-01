import { useSyncExternalStore } from "react";

const never = () => () => {};
/** False in the page as it was built, which can be seen before its script has come. Until then a press would be lost. */
export const useAwake = () => useSyncExternalStore(never, () => true, () => false);
