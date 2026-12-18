import { createContext, useContext } from "react";

export const PermissionsContext = createContext<ReadonlySet<string>>(new Set());

export const usePermissions = () => useContext(PermissionsContext);
