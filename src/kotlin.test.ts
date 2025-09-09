import { getMethodAliasName, getMethodTypings, getParamsTypings } from "./kotlin";
import { MethodObject, OpenrpcDocument as OpenRPC } from "@open-rpc/meta-schema";

const getTestOpenRPCDocument = () => ({
  info: {
    title: "test-client",
    version: "1.0.0",
  },
  methods: [
    {
      name: "list_pets",
      params: [
        {
          name: "limit",
          required: false,
          schema: {
            type: "integer",
            format: "int64",
          },
        },
      ],
      result: {
        name: "pets",
        schema: {
          type: "array",
          items: {
            title: "Pet",
            type: "object",
            properties: {
              id: { type: "integer", format: "int64" },
              name: { type: "string" },
              tag: { type: "string" },
            },
            required: ["id", "name"],
          },
        },
      },
    },
    {
      name: "create_pet",
      params: [
        {
          name: "newPetName",
          required: true,
          schema: {
            type: "string",
          },
        },
        {
          name: "newPetTag",
          required: false,
          schema: {
            type: "string",
          },
        },
      ],
      result: {
        name: "result",
        schema: {
          type: "null",
        },
      },
    },
    {
      name: "get_pet",
      params: [
        {
          name: "petId",
          required: true,
          schema: {
            type: "integer",
            format: "int64",
          },
        },
      ],
      result: {
        name: "pet",
        schema: {
          title: "Pet",
          type: "object",
          properties: {
            id: { type: "integer", format: "int64" },
            name: { type: "string" },
            tag: { type: "string" },
          },
          required: ["id", "name"],
        },
      },
    },
  ],
  openrpc: "1.0.0",
} as OpenRPC);

describe("kotlin", () => {
  describe("getMethodAliasName", () => {
    it("returns language-safe method name", () => {
      const method = {
        name: "list_pets",
        params: [],
        result: { name: "result", schema: true },
      } as MethodObject;

      expect(getMethodAliasName(method)).toBe("ListPets");
    });

    it("handles method names with spaces and special characters", () => {
      const method = {
        name: "foo bar-baz",
        params: [],
        result: { name: "result", schema: true },
      } as MethodObject;

      expect(getMethodAliasName(method)).toBe("FooBarBaz");
    });
  });

  describe("getParamsTypings", () => {
    it("returns parameter typings for all methods", () => {
      const result = getParamsTypings(getTestOpenRPCDocument());
      
      // Check structure rather than exact type names (which are dynamically generated)
      expect(result).toMatch(/limit: Integer\w+\? = null/);
      expect(result).toMatch(/newPetName: String\w+, newPetTag: String\w+\? = null/);
      expect(result).toMatch(/petId: Integer\w+/);
    });

    it("handles methods with no parameters", () => {
      const doc = {
        ...getTestOpenRPCDocument(),
        methods: [
          {
            name: "get_status",
            params: [],
            result: {
              name: "status",
              schema: { type: "string" },
            },
          },
        ],
      } as OpenRPC;

      expect(getParamsTypings(doc)).toBe("");
    });
  });

  describe("getMethodTypings", () => {
    it("returns method signatures for all methods", () => {
      const result = getMethodTypings(getTestOpenRPCDocument());
      
      // Check structure rather than exact type names (which are dynamically generated)
      expect(result).toMatch(/suspend fun ListPets\(limit: Integer\w+\? = null\): \w+/);
      expect(result).toMatch(/suspend fun CreatePet\(newPetName: String\w+, newPetTag: String\w+\? = null\): \w+/);
      expect(result).toMatch(/suspend fun GetPet\(petId: Integer\w+\): Pet/);
    });

    it("handles methods with no parameters", () => {
      const doc = {
        ...getTestOpenRPCDocument(),
        methods: [
          {
            name: "get_status",
            params: [],
            result: {
              name: "status",
              schema: { type: "string" },
            },
          },
        ],
      } as OpenRPC;

      expect(getMethodTypings(doc)).toMatch(/suspend fun GetStatus\(\): String\w+/);
    });

    it("handles different return types correctly", () => {
      const doc = {
        info: { title: "test", version: "1.0.0" },
        methods: [
          {
            name: "get_number",
            params: [],
            result: {
              name: "number",
              schema: { type: "integer" },
            },
          },
          {
            name: "get_boolean",
            params: [],
            result: {
              name: "flag",
              schema: { type: "boolean" },
            },
          },
          {
            name: "get_array",
            params: [],
            result: {
              name: "items",
              schema: {
                type: "array",
                items: { type: "string" },
              },
            },
          },
        ],
        openrpc: "1.0.0",
      } as OpenRPC;

      const result = getMethodTypings(doc);
      expect(result).toMatch(/suspend fun GetNumber\(\): Integer\w+/);
      expect(result).toMatch(/suspend fun GetBoolean\(\): Boolean\w+/);
      expect(result).toMatch(/suspend fun GetArray\(\): \w+/);
    });
  });

  describe("parameter handling", () => {
    it("correctly handles required and optional parameters", () => {
      const method = {
        name: "test_method",
        params: [
          {
            name: "requiredParam",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "optionalParam",
            required: false,
            schema: { type: "integer" },
          },
        ],
        result: {
          name: "result",
          schema: { type: "string" },
        },
      } as MethodObject;

      const result = getMethodTypings({ 
        info: { title: "test", version: "1.0.0" },
        methods: [method],
        openrpc: "1.0.0",
      } as OpenRPC);

      expect(result).toMatch(/suspend fun TestMethod\(requiredParam: String\w+, optionalParam: Integer\w+\? = null\): String\w+/);
    });

    it("handles complex object parameters", () => {
      const method = {
        name: "complex_method",
        params: [
          {
            name: "user",
            required: true,
            schema: {
              title: "User",
              type: "object",
              properties: {
                id: { type: "integer" },
                name: { type: "string" },
              },
            },
          },
        ],
        result: {
          name: "success",
          schema: { type: "boolean" },
        },
      } as MethodObject;

      const result = getMethodTypings({
        info: { title: "test", version: "1.0.0" },
        methods: [method],
        openrpc: "1.0.0",
      } as OpenRPC);

      expect(result).toMatch(/suspend fun ComplexMethod\(user: User\): Boolean\w+/);
    });
  });

  describe("edge cases", () => {
    it("handles boolean schema types", () => {
      const method = {
        name: "boolean_test",
        params: [
          {
            name: "alwaysTrue",
            required: true,
            schema: true,
          },
        ],
        result: {
          name: "alwaysFalse",
          schema: false,
        },
      } as MethodObject;

      const result = getMethodTypings({
        info: { title: "test", version: "1.0.0" },
        methods: [method],
        openrpc: "1.0.0",
      } as OpenRPC);

      expect(result).toBe("suspend fun BooleanTest(alwaysTrue: AlwaysTrue): AlwaysFalse");
    });

    it("handles empty method name gracefully", () => {
      const method = {
        name: "",
        params: [],
        result: { name: "result", schema: { type: "string" } },
      } as MethodObject;

      expect(() => getMethodAliasName(method)).not.toThrow();
      expect(getMethodAliasName(method)).toBe("UnnamedMethod");
    });
  });
});