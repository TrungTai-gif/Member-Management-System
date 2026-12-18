/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CustomerPartner } from './CustomerPartner';
import type { EnterpriseCustomer } from './EnterpriseCustomer';
import type { ExecutiveCommitee } from './ExecutiveCommitee';
import type { IndividualCustomer } from './IndividualCustomer';
import type { IndividualPartner } from './IndividualPartner';
import type { JoinEvent } from './JoinEvent';
import type { JoinMeeting } from './JoinMeeting';
import type { MemberFee } from './MemberFee';
import type { Payment } from './Payment';
import type { Sponsor } from './Sponsor';
export type Member = {
    loginCode?: string | null;
    memberType: string;
    memberQrCode?: string | null;
    isDeleted?: boolean;
    deletedAt?: string | null;
    deletedBy?: string | null;
    individualCustomer?: IndividualCustomer;
    enterpriseCustomer?: EnterpriseCustomer;
    executiveCommitee?: ExecutiveCommitee;
    customerPartner?: CustomerPartner;
    individualPartner?: IndividualPartner;
    joinMeetings?: Array<JoinMeeting> | null;
    memberFees?: Array<MemberFee> | null;
    payments?: Array<Payment> | null;
    sponsors?: Array<Sponsor> | null;
    joinEvents?: Array<JoinEvent> | null;
};

