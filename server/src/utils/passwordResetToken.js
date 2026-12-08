
import { randomBytes, createHash } from "node:crypto";

const generatePasswordResetToken = () => {
  const resetToken = randomBytes(32).toString("hex");

  const resetTokenHash = createHash("sha256")
    .update(resetToken)
    .digest("hex");

  return {
    resetToken,
    resetTokenHash,
  };
};

export default generatePasswordResetToken;
