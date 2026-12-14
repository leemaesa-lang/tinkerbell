export type MockConsumerProfileSaveInput = {
  nickname: string;
  referralCode?: string;
};

export type MockConsumerProfileSaveResult = {
  profile: { nickname: string };
};
