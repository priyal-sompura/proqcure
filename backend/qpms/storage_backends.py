import uuid

from storages.backends.s3boto3 import S3Boto3Storage


class StaticStorage(S3Boto3Storage):
    location = 'static'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class PublicMediaStorage(S3Boto3Storage):
    location = 'media'
    default_acl = 'public-read'
    file_overwrite = False


class PrivateMediaStorage(S3Boto3Storage):
    location = 'OrganizationLogo'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class CompanyDocumentsStorage(S3Boto3Storage):
    location = 'CompanyDocuments'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class MemberProfileImagePrivateMediaStorage(S3Boto3Storage):
    location = 'ProfileImage'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class CareerPagePrivateMediaStorage(S3Boto3Storage):
    location = 'OrganizationCareerPageBanners'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class MembersKYCPrivateMediaStorage(S3Boto3Storage):
    location = 'KYCDocuments'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class CandidateResumePrivateMediaStorage(S3Boto3Storage):
    location = 'CandidateResumes'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class OfferLetterPrivateMediaStorage(S3Boto3Storage):
    location = 'CandidateOfferLetter'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class RequestDocumentPrivateMediaStorage(S3Boto3Storage):
    location = 'RequestDocument'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class LeaveDocumentPrivateMediaStorage(S3Boto3Storage):
    location = 'LeaveDocument'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class CategoryDocumentPrivateMediaStorage(S3Boto3Storage):
    location = 'CategoryDocument'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class MemberPayslipUploadMediaStorage(S3Boto3Storage):
    location = 'MemberSalaryPayslip'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class SalesProductImageMediaStorage(S3Boto3Storage):
    location = 'SalesProduct'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False
    

class SalesProductMediaStorage(S3Boto3Storage):
    location = 'SalesProduct'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class VenderInvoiceUploadMediaStorage(S3Boto3Storage):
    location = 'venderinvoice'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class SalesCustomerInvoiceMediaStorage(S3Boto3Storage):
    location = 'MemberSalaryPayslip'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class VenderinvoicefileMediaStorage(S3Boto3Storage):
    location = 'Venderinvoicefile'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class CustomerinvoicefileMediaStorage(S3Boto3Storage):
    location = 'Customerinvoicefile'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class BarcodesMediaStorage(S3Boto3Storage):
    location = 'Barcodefile'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False

class PostMediafileStorage(S3Boto3Storage):
    location = 'PostMediafile'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False
    
    
class CommentMediafileStorage(S3Boto3Storage):
    location = 'CommentMediafile'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class AttachmentMediafileStorage(S3Boto3Storage):
    location = 'AttachmentMediafile'
    
    
class ProjectAttachmentPrivateMediaStorage(S3Boto3Storage):
    location = 'Project'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class MemberExitMediafileStorage(S3Boto3Storage):
    location = 'MemberExitMedia'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False
    
    
class ImageCategoryStorage(S3Boto3Storage):
    location = 'CategoryImage'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False


class ThumbnailCategoryStorage(S3Boto3Storage):
    location = 'CategoryThumbnail'
    default_acl = 'private'
    file_overwrite = False
    custom_domain = False
    

class QRCodeFileStorage(S3Boto3Storage):
    location = "QRCodes"
    default_acl = "private"
    file_overwrite = False
    custom_domain = False
    

class  ProductImageStorage(S3Boto3Storage):
    location = "ProductImage"
    default_acl = "private"
    file_overwrite = False
    custom_domain = False