package com.alexdev.services;

import com.alexdev.domain.category.Category;
import com.alexdev.domain.group.Group;
import com.alexdev.domain.product.Product;
import com.alexdev.domain.product.ProductStatus;
import com.alexdev.dtos.request.product.ProductCreateDTO;
import com.alexdev.dtos.request.product.ProductStatusUpdateDTO;
import com.alexdev.dtos.request.product.ProductUpdateDTO;
import com.alexdev.dtos.response.product.ProductDetailsDTO;
import com.alexdev.dtos.response.product.ProductSummaryDTO;
import com.alexdev.exceptions.BusinessException;
import com.alexdev.exceptions.ResourceNotFoundException;
import com.alexdev.mappers.ProductMapper;
import com.alexdev.repositories.CategoryRepository;
import com.alexdev.repositories.GroupRepository;
import com.alexdev.repositories.ItemSoldRepository;
import com.alexdev.repositories.ProductRepository;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductMapper productMapper;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private GroupRepository groupRepository;

    @Mock
    private ItemSoldRepository itemSoldRepository;

    @InjectMocks
    private ProductService productService;

    @Nested
    class FindAllProducts {

        @Test
        void shouldFindAllProducts() {
            // Arrange
            List<Product> products = List.of(createProduct());
            ProductSummaryDTO summary = mock(ProductSummaryDTO.class);
            List<ProductSummaryDTO> expected = List.of(summary);

            when(productRepository.findAll()).thenReturn(products);
            when(productMapper.productEntityListToProductSummaryDTOList(products))
                    .thenReturn(expected);

            // Act
            List<ProductSummaryDTO> result = productService.findAllProducts();

            // Assert
            assertSame(expected, result);
            assertEquals(1, result.size());
            verify(productRepository).findAll();
            verify(productMapper).productEntityListToProductSummaryDTOList(products);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenProductListIsEmpty() {
            when(productRepository.findAll()).thenReturn(List.of());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.findAllProducts());

            verify(productRepository).findAll();
            verifyNoInteractions(productMapper);
        }
    }

    @Nested
    class FindProductById {

        @Test
        void shouldFindProductById() {
            // Arrange
            Product product = createProduct();
            ProductDetailsDTO expected = mock(ProductDetailsDTO.class);

            when(productRepository.findById(1L)).thenReturn(Optional.of(product));
            when(productMapper.productEntityToProductDetailsDTO(product))
                    .thenReturn(expected);

            // Act
            ProductDetailsDTO result = productService.findProductById(1L);

            // Assert
            assertSame(expected, result);
            verify(productRepository).findById(1L);
            verify(productMapper).productEntityToProductDetailsDTO(product);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenProductIsNotFound() {
            when(productRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.findProductById(1L));

            verify(productRepository).findById(1L);
            verifyNoInteractions(productMapper);
        }
    }

    @Nested
    class CreateProduct {

        @Test
        void shouldCreateProductWithCategoryAndGroup() {
            // Arrange
            ProductCreateDTO dto = new ProductCreateDTO(
                    "Product",
                    BigDecimal.valueOf(10),
                    1L,
                    1L,
                    ProductStatus.ACTIVE);

            Product product = createProduct();
            Product savedProduct = createProduct();
            Category category = createCategory();
            Group group = createGroup();
            ProductDetailsDTO expected = mock(ProductDetailsDTO.class);

            when(productMapper.productCreateDTOToProductEntity(dto)).thenReturn(product);
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
            when(groupRepository.findById(1L)).thenReturn(Optional.of(group));
            when(productRepository.save(product)).thenReturn(savedProduct);
            when(productMapper.productEntityToProductDetailsDTO(savedProduct))
                    .thenReturn(expected);

            // Act
            ProductDetailsDTO result = productService.createProduct(dto);

            // Assert
            assertSame(expected, result);
            assertSame(category, product.getCategory());
            assertSame(group, product.getGroup());

            verify(productMapper).productCreateDTOToProductEntity(dto);
            verify(categoryRepository).findById(1L);
            verify(groupRepository).findById(1L);
            verify(productRepository).save(same(product));
            verify(productMapper).productEntityToProductDetailsDTO(same(savedProduct));
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenCategoryIsNotFound() {
            ProductCreateDTO dto = mock(ProductCreateDTO.class);
            Product product = new Product();

            when(dto.categoryId()).thenReturn(10L);
            when(productMapper.productCreateDTOToProductEntity(dto)).thenReturn(product);
            when(categoryRepository.findById(10L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.createProduct(dto));

            verify(productMapper).productCreateDTOToProductEntity(dto);
            verify(categoryRepository).findById(10L);
            verifyNoInteractions(groupRepository, productRepository);
            verify(productMapper, never()).productEntityToProductDetailsDTO(any());
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenGroupIsNotFound() {
            ProductCreateDTO dto = mock(ProductCreateDTO.class);
            Product product = new Product();
            Category category = mock(Category.class);

            when(dto.categoryId()).thenReturn(10L);
            when(dto.groupId()).thenReturn(20L);
            when(productMapper.productCreateDTOToProductEntity(dto)).thenReturn(product);
            when(categoryRepository.findById(10L)).thenReturn(Optional.of(category));
            when(groupRepository.findById(20L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.createProduct(dto));

            verify(productMapper).productCreateDTOToProductEntity(dto);
            verify(categoryRepository).findById(10L);
            verify(groupRepository).findById(20L);
            verifyNoInteractions(productRepository);
            verify(productMapper, never()).productEntityToProductDetailsDTO(any());
        }
    }

    @Nested
    class UpdateProductStatus {

        @Test
        void shouldUpdateProductStatus() {

            // Arrange
            Product product = createProduct();
            ProductStatusUpdateDTO dto = mock(ProductStatusUpdateDTO.class);
            ProductDetailsDTO expected = mock(ProductDetailsDTO.class);

            when(dto.status()).thenReturn(ProductStatus.INACTIVE);
            when(productRepository.findById(1L)).thenReturn(Optional.of(product));
            when(productMapper.productEntityToProductDetailsDTO(product))
                    .thenAnswer(invocation -> {
                        // The service must change the status before mapping the response.
                        assertEquals(ProductStatus.INACTIVE, product.getStatus());
                        return expected;
                    });

            // Act
            ProductDetailsDTO result = productService.updateProductStatus(1L, dto);

            // Assert
            assertSame(expected, result);
            assertEquals(ProductStatus.INACTIVE, product.getStatus());
            verify(productRepository).findById(1L);
            verify(productMapper).productEntityToProductDetailsDTO(same(product));
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenProductIsNotFound() {
            ProductStatusUpdateDTO dto = mock(ProductStatusUpdateDTO.class);

            when(productRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.updateProductStatus(1L, dto));

            verify(productRepository).findById(1L);
            verifyNoInteractions(productMapper);
        }

        @Test
        void shouldThrowBusinessExceptionWhenProductIsAlreadyActive() {
            Product product = createProduct();
            ProductStatusUpdateDTO dto = mock(ProductStatusUpdateDTO.class);

            when(dto.status()).thenReturn(ProductStatus.ACTIVE);
            when(productRepository.findById(1L)).thenReturn(Optional.of(product));

            assertThrows(BusinessException.class,
                    () -> productService.updateProductStatus(1L, dto));

            assertEquals(ProductStatus.ACTIVE, product.getStatus());
            verify(productRepository).findById(1L);
            verifyNoInteractions(productMapper);
        }

        @Test
        void shouldThrowBusinessExceptionWhenProductIsAlreadyInactive() {
            Product product = createProduct();
            product.setStatus(ProductStatus.INACTIVE);
            ProductStatusUpdateDTO dto = mock(ProductStatusUpdateDTO.class);

            when(dto.status()).thenReturn(ProductStatus.INACTIVE);
            when(productRepository.findById(1L)).thenReturn(Optional.of(product));

            assertThrows(BusinessException.class,
                    () -> productService.updateProductStatus(1L, dto));

            assertEquals(ProductStatus.INACTIVE, product.getStatus());
            verify(productRepository).findById(1L);
            verifyNoInteractions(productMapper);
        }
    }

    @Nested
    class UpdateProduct {

        @Test
        void shouldUpdateExistingProduct() {
            // Arrange
            Product product = createProduct();
            ProductUpdateDTO dto = mock(ProductUpdateDTO.class);
            ProductDetailsDTO expected = mock(ProductDetailsDTO.class);

            when(productRepository.findById(1L)).thenReturn(Optional.of(product));
            when(productMapper.productEntityToProductDetailsDTO(product))
                    .thenReturn(expected);

            // Act
            ProductDetailsDTO result = productService.updateProduct(1L, dto);

            // Assert
            assertSame(expected, result);
            verify(productRepository).findById(1L);
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenProductIsNotFound() {
            ProductUpdateDTO dto = mock(ProductUpdateDTO.class);

            when(productRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.updateProduct(1L, dto));

            verify(productRepository).findById(1L);
            verifyNoInteractions(productMapper);
        }
    }

    @Nested
    class DeleteProductById {

        @Test
        void shouldDeleteProductById() {
            // Arrange
            Product product = createProduct();

            when(productRepository.findById(1L)).thenReturn(Optional.of(product));
            when(itemSoldRepository.existsByProductId(1L)).thenReturn(false);

            // Act
            productService.deleteProductById(1L);

            // Assert
            verify(productRepository).findById(1L);
            verify(itemSoldRepository).existsByProductId(1L);
            verify(productRepository).delete(same(product));
        }

        @Test
        void shouldThrowResourceNotFoundExceptionWhenProductIsNotFound() {
            when(productRepository.findById(1L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class,
                    () -> productService.deleteProductById(1L));

            verify(productRepository).findById(1L);
            verifyNoInteractions(itemSoldRepository);
            verify(productRepository, never()).delete(any());
        }

        @Test
        void shouldThrowBusinessExceptionWhenProductHasAlreadyBeenSold() {
            Product product = createProduct();

            when(productRepository.findById(1L)).thenReturn(Optional.of(product));
            when(itemSoldRepository.existsByProductId(1L)).thenReturn(true);

            assertThrows(BusinessException.class,
                    () -> productService.deleteProductById(1L));

            verify(productRepository).findById(1L);
            verify(itemSoldRepository).existsByProductId(1L);
            verify(productRepository, never()).delete(any());
        }
    }

    private Group createGroup() {
        Group group = new Group();
        group.setId(1L);
        group.setName("Group");
        return group;
    }

    private Category createCategory() {
        Category category = new Category();
        category.setId(1L);
        category.setName("Category");
        return category;
    }

    private Product createProduct() {
        Product product = new Product();
        product.setId(1L);
        product.setName("Product");
        product.setCurrentPrice(BigDecimal.valueOf(10));
        product.setStatus(ProductStatus.ACTIVE);
        return product;
    }
}
