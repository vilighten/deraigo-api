import { Gender } from '../../../generated/prisma/client';

export interface DemoCustomer {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  city: string;
  stateName: string;
  phone: string;
}

export const DEMO_CUSTOMERS: DemoCustomer[] = [
  {
    email: 'fatima.khan@example.pk',
    username: 'fatimakhan',
    firstName: 'Fatima',
    lastName: 'Khan',
    gender: Gender.FEMALE,
    city: 'Lahore',
    stateName: 'Punjab',
    phone: '+923001234567',
  },
  {
    email: 'ahmed.raza@example.pk',
    username: 'ahmedraza',
    firstName: 'Ahmed',
    lastName: 'Raza',
    gender: Gender.MALE,
    city: 'Karachi',
    stateName: 'Sindh',
    phone: '+923011234567',
  },
  {
    email: 'ayesha.noor@example.pk',
    username: 'ayeshanoor',
    firstName: 'Ayesha',
    lastName: 'Noor',
    gender: Gender.FEMALE,
    city: 'Islamabad',
    stateName: 'Islamabad Capital Territory',
    phone: '+923021234567',
  },
  {
    email: 'bilal.hussain@example.pk',
    username: 'bilalhussain',
    firstName: 'Bilal',
    lastName: 'Hussain',
    gender: Gender.MALE,
    city: 'Faisalabad',
    stateName: 'Punjab',
    phone: '+923031234567',
  },
];

export const DEMO_PASSWORD = 'Deraigo@12345';
