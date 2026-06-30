export const ShowHifzPageTo = ['admin', 'editorHifz'];
export const ShowMornPageTo = ['admin', 'editorMorn'];
export const ShowEvennPageTo = ['admin', 'editorEven'];
export const ShowFinPageTo = ['admin', 'editorFin'];
export const ShowAdminPageTo = ['admin'];
export const ShowApplicationsPageTo = ['admin', 'editorApp'];
export const ShowAlGhaffarPageTo = ['admin', 'editorAlGhaffar'];

// Checks if a comma-separated user_roll string contains any of the allowed roles.
export const hasRole = (userRollString, allowedRoles) => {
    const userRoles = userRollString
        ? userRollString.split(',').map(r => r.trim()).filter(Boolean)
        : [];
    return allowedRoles.some(r => userRoles.includes(r));
};
