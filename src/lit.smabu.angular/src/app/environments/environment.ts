export const environment = {
  apiBaseUrl: 'http://localhost:5100',
  auth: {
    clientId: 'f5524605-80eb-471a-ae81-8b0c7ea83ad4',
    authority: 'https://login.microsoftonline.com/common',
    loginScopes: ['User.Read'],
    apiScope: 'api://f5524605-80eb-471a-ae81-8b0c7ea83ad4/access_as_user',
  },
} as const;
