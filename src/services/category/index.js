import { instance } from "../instance";

export const getDefaultCategoryApi = async ({ signal } = {}) => {
  const response = await instance.get("/category/default?PageSize=200", { signal, timeout: 20_000 });
  return response.data;
};
