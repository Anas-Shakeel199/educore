
class ApiResponse {
  constructor(
    statusCode,
    data,
    message = "Request successful"
  ) {
    this.statusCode = statusCode;
    this.success = true;
    this.message = message;
    this.data = data;
  }
}

export default ApiResponse;
