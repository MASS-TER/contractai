export type MemberRole = 'owner' | 'admin' | 'legal' | 'business' | 'viewer';
export type MemberStatus = 'active' | 'invited' | 'disabled';

export interface OrgMember {
  email: string;
  displayName: string;
  photoURL: string;
  role: MemberRole;
  department: string;
  status: MemberStatus;
  lastLogin: Date;
  joinedAt: Date;
}
