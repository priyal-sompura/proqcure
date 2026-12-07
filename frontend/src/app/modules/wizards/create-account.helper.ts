interface ICreateAccount {
  name: any;
  code: any;
  phone_number: any;
  email:any,
  currency:any,
  country: any;
  country_code: any;
  business_structure:any;
  logo: any
  work_address:any;
  industry: any;
  show_product_in_proqcure_mart: boolean;
  type: any;
  join_as_same_comapny: boolean;
  join_also_as_cutomer: boolean;
  business_address_name:any,
  same_billing_address: boolean;
  billing_address_name: any;
  billing_address: any;
  same_business_address: boolean;
  business_address: any;
  join_as_both: boolean;
  fax_no: any;
  website: any;
  linkedin: any;
  twitter: any;
  facebook: any;
  instagram: any;
  company_documents: any;
}

const inits: ICreateAccount = {
  name: '',
  code: '',
  currency:'',
  phone_number: '',
  business_structure:'',
  country: '',
  country_code: '91',
  logo: '',
  work_address:{},
  industry: '',
  show_product_in_proqcure_mart: false,
  type: '1',
  same_billing_address: true,
  billing_address_name: '',
  business_address_name:'',
  billing_address: null,
  same_business_address: true,
  business_address: null,
  join_as_same_comapny: false,
  join_also_as_cutomer: false,
  join_as_both: false,
  fax_no: '',
  website: '',
  linkedin: '',
  twitter: '',
  facebook: '',
  instagram: '',
  company_documents: [],
  email: '',
};

interface IcreateMember {
   first_name: any;
   last_name: any;
   email: any;
   memebr_phone_number: any;
   memebr_department: any;
   memebr_designation: any
   gender: any;
   org_member_id: any;
   birthday: any;
   member_type: any;
   departments: any;
   business_structure: string;
   workAddressName: any; 
   date_of_joining: any;
   password: any;
   business_address_name: string;
   user: any;
   membertypes: any;
   designations: any;
   country_code:any,
}

const initMember: IcreateMember = {
   // member

   first_name: '',
   last_name: '',
   email: '',
   memebr_phone_number: '',
   memebr_department: '',
   memebr_designation: '',
   gender: '',
   org_member_id: '',
   birthday: '',
   member_type: '',
   departments: '',
   business_structure: '',
   workAddressName: '', 
   date_of_joining: '',
   password: '',
   business_address_name: '',
   user: '',
   membertypes: '',
   designations: '',
   country_code:''
}

interface ICreateIdentification {
  identification_expiry: any,
  identification_file: any,
  identification_name: any
  component: any
};

interface ICreateWorkAddress {
  state: string;
  city: string;
  workAddressName: any,
  zipcode: any;
  address_line_1: any;
  address_line_2: any;
  country: any,
  postal_code: any
};
const initWorkAddress: ICreateWorkAddress = {
  state: '',
  city: '',
  workAddressName: '',
  zipcode: '',
  address_line_1: '',
  address_line_2: '',
  country: '',
  postal_code: ''
};
interface ICreateBillingAddress {
  state: string;
  city: string;
  zipcode: any;
  address_line_1: any;
  address_line_2: any;
  country: any,
  billing_address_name: any,
  postal_code: any
  
}

const initBillingAddress: ICreateBillingAddress = {
  state: '',
  city: '',
  zipcode: '',
  billing_address_name: '',
  address_line_1: '',
  address_line_2: '',
  country: '',
  postal_code: ''
};

interface ICreateBusinessAddress {
  state: string;
  city: string;
  zipcode: any;
  address_line_1: any;
  address_line_2: any;
  country: any,
  business_address_name: any,
  postal_code: any
}

const initBusinessAddress: ICreateBusinessAddress = {
  state: '',
  city: '',
  zipcode: '',
  address_line_1: '',
  address_line_2: '',
  country: '',
  postal_code: '',
  business_address_name: ''
};


const identificationInits: ICreateIdentification = {
  identification_expiry: '',
  identification_file: '',
  identification_name: '',
  component: []
}
export {
  ICreateAccount, inits,
  ICreateIdentification, identificationInits,
  initWorkAddress, ICreateWorkAddress,
  initBillingAddress, ICreateBillingAddress,
  initBusinessAddress, ICreateBusinessAddress,
  IcreateMember, initMember
};
