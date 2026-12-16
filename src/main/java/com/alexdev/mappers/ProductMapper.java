package com.alexdev.mappers;

import com.alexdev.dtos.request.product.ProductCreateDTO;
import com.alexdev.dtos.request.product.ProductUpdateDTO;
import com.alexdev.dtos.response.product.ProductSummaryDTO;
import com.alexdev.dtos.response.product.ProductDetailsDTO;
import com.alexdev.domain.product.Product;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(
        componentModel = "spring",
        uses = {
                CategoryMapper.class,
                GroupMapper.class
        })
public interface ProductMapper {

    Product productCreateDTOToProductEntity(ProductCreateDTO productCreateDTO);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "name", ignore = true)
    @Mapping(target = "currentPrice", ignore = true)
    @Mapping(target = "category", ignore = true)
    @Mapping(target = "group", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    void updateProductFromDTO(
            ProductUpdateDTO productUpdateDTO,
            @MappingTarget Product product
    );

    ProductDetailsDTO productEntityToProductDetailsDTO(Product product);

    ProductSummaryDTO productEntityToProductSummaryDTO(Product product);

    List<ProductSummaryDTO> productEntityListToProductSummaryDTOList(List<Product> products);
}