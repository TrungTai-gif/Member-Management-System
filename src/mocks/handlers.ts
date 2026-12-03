import { activityHandlers } from "./handlers/activity";
import { adminAccountHandlers } from "./handlers/adminAccount";
import { authHandlers } from "./handlers/auth";
import { categoryHandlers } from "./handlers/category";
import { clubHandlers } from "./handlers/club";
import { committeeHandlers } from "./handlers/committee";
import { contactHandlers } from "./handlers/contact";
import { documentHandlers } from "./handlers/document";
import { enterpriseCustomerHandlers } from "./handlers/enterpriseCustomer";
import { individualCustomerHandlers } from "./handlers/individualCustomer";
import { meetingHandlers } from "./handlers/meeting";
import { memberFeeHandlers } from "./handlers/memberFee";
import { membershipLevelHandlers } from "./handlers/membershipLevel";
import { notificationHandlers } from "./handlers/notification";
import { partnerHandlers } from "./handlers/partner";
import { roleHandlers } from "./handlers/role";
import { searchHandlers } from "./handlers/search";
import { sponsorHandlers } from "./handlers/sponsor";
import { isTestEnv, mockConfig } from "./mockConfig";

export const handlers = [
  ...(isTestEnv || mockConfig.committee ? committeeHandlers : []),
  ...(isTestEnv || mockConfig.enterprise ? enterpriseCustomerHandlers : []),
  ...(isTestEnv || mockConfig.individual ? individualCustomerHandlers : []),
  ...(isTestEnv || mockConfig.partner ? partnerHandlers : []),
  ...(isTestEnv || mockConfig.role ? roleHandlers : []),
  ...(isTestEnv || mockConfig.adminAccount ? adminAccountHandlers : []),
  ...(isTestEnv || mockConfig.auth ? authHandlers : []),
  ...(isTestEnv || mockConfig.activity ? activityHandlers : []),
  ...(isTestEnv || mockConfig.meeting ? meetingHandlers : []),
  ...(isTestEnv || mockConfig.search ? searchHandlers : []),
  ...(isTestEnv || mockConfig.memberFee || mockConfig.payment
    ? memberFeeHandlers
    : []),
  ...(isTestEnv || mockConfig.membershipLevel ? membershipLevelHandlers : []),
  ...(isTestEnv || mockConfig.sponsor ? sponsorHandlers : []),
  ...(isTestEnv || mockConfig.category ? categoryHandlers : []),
  ...(isTestEnv || mockConfig.club ? clubHandlers : []),
  ...(isTestEnv || mockConfig.notification ? notificationHandlers : []),
  ...(isTestEnv || mockConfig.document ? documentHandlers : []),
  ...(isTestEnv || mockConfig.contact ? contactHandlers : []),
];
